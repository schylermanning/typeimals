import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GameRenderer } from './game/renderer'
import { ANIMALS, DEFAULT_ANIMAL, spriteUrl } from './game/animals'
import { PermissionCard } from './components/PermissionCard'
import logoUrl from './assets/logo.jpg'

function App(): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<GameRenderer | null>(null)
  const [score, setScore] = useState(0)
  const [currentScale, setCurrentScale] = useState('large')
  const isHovering = useRef(false)

  // We determine if we are showing settings by the URL hash
  const isSettings = window.location.hash === '#settings'

  useEffect(() => {
    if (isSettings) return // Don't run game on settings page

    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new GameRenderer(canvasRef.current, (targetWidth, targetHeight) => {
        let scoreHeight = 70 // large (targetWidth === 300)
        if (targetWidth === 150) scoreHeight = 45
        if (targetWidth === 100) scoreHeight = 35

        // Window width needs a little padding so we don't clip effects
        const winWidth = targetWidth + 40
        const winHeight = Math.ceil(targetHeight + scoreHeight)

        window.api?.resizeWindow(winWidth, winHeight)
      })
    }

    const initStore = async (): Promise<void> => {
      const savedScore = await window.api?.store.get('score')
      if (typeof savedScore === 'number') setScore(savedScore)

      const savedScale = await window.api?.store.get('activeScale')
      if (typeof savedScale === 'string') {
        setCurrentScale(savedScale)
        window.api?.setScale(savedScale)
      }

      const savedAnimal = await window.api?.store.get('activeAnimal')
      if (typeof savedAnimal === 'string') {
        window.api?.setAnimal(savedAnimal)
      }
    }
    initStore()

    const unsubKeystroke = window.api?.onKeystroke((data) => {
      setScore(data.count)
      if (rendererRef.current) {
        rendererRef.current.handleKeystroke(data.wpm)
      }
    })

    const unsubAnimal = window.api?.onSetAnimal((animalId) => {
      if (rendererRef.current) {
        rendererRef.current.setAnimal(animalId)
      }
    })

    const unsubScale = window.api?.onSetScale((scale) => {
      if (rendererRef.current) {
        rendererRef.current.setScale(scale)
      }
      setCurrentScale(scale)
    })

    const handleMouseMove = (e: MouseEvent): void => {
      if (!rendererRef.current || !canvasRef.current) return
      const hit = rendererRef.current.checkHit(e.clientX, e.clientY)
      if (hit !== isHovering.current) {
        isHovering.current = hit
        window.api?.setIgnoreMouseEvents(!hit, { forward: true })

        // Dynamically update drag region style
        canvasRef.current.style.setProperty('-webkit-app-region', hit ? 'drag' : 'no-drag')
      }
    }

    window.addEventListener('mousemove', handleMouseMove)

    return (): void => {
      if (unsubKeystroke) unsubKeystroke()
      if (unsubAnimal) unsubAnimal()
      if (unsubScale) unsubScale()
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [isSettings])

  if (isSettings) {
    return <SettingsView />
  }

  const getScoreWidth = (): string => {
    if (currentScale === 'large') return 'w-[260px]'
    if (currentScale === 'medium') return 'w-[130px]'
    return 'w-[85px]'
  }

  const getScoreTextSize = (): string => {
    if (currentScale === 'large') return 'text-2xl py-2 border-4'
    if (currentScale === 'medium') return 'text-lg py-1 border-2'
    return 'text-sm py-0.5 border-2'
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden pointer-events-none flex flex-col justify-end items-center pb-4">
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          position: 'absolute',
          top: 0,
          left: 0,
          // Default to no-drag
          ...({ WebkitAppRegion: 'no-drag' } as React.CSSProperties)
        }}
      />
      {/* Retro Game Score Overlay */}
      <div className={`relative flex pointer-events-none z-50 ${getScoreWidth()}`}>
        <div
          data-testid="score"
          className={`w-full bg-black/90 border-[#ffb347] rounded-md shadow-[0_0_15px_rgba(255,179,71,0.5)] text-[#ffb347] font-mono text-center tracking-widest font-black ${getScoreTextSize()}`}
        >
          {score.toString().padStart(8, '0')}
        </div>
      </div>
    </div>
  )
}

export default App

function SettingsView(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState('settings')
  const [alwaysOnTop, setAlwaysOnTop] = useState(true)
  const [activeAnimal, setActiveAnimal] = useState<string>(DEFAULT_ANIMAL)
  const [activeScale, setActiveScale] = useState('large')

  useEffect(() => {
    const loadSettings = async (): Promise<void> => {
      const top = await window.api?.store.get('alwaysOnTop')
      if (typeof top === 'boolean') setAlwaysOnTop(top)

      const animal = await window.api?.store.get('activeAnimal')
      if (typeof animal === 'string') setActiveAnimal(animal)

      const scale = await window.api?.store.get('activeScale')
      if (typeof scale === 'string') setActiveScale(scale)
    }
    loadSettings()
  }, [])

  const toggleAlwaysOnTop = (): void => {
    const newVal = !alwaysOnTop
    setAlwaysOnTop(newVal)
    window.api?.setAlwaysOnTop(newVal)
    window.api?.store.set('alwaysOnTop', newVal)
  }

  const changeAnimal = (animalId: string): void => {
    setActiveAnimal(animalId)
    window.api?.setAnimal(animalId)
    window.api?.store.set('activeAnimal', animalId)
  }

  const changeScale = (scale: string): void => {
    setActiveScale(scale)
    window.api?.setScale(scale)
    window.api?.store.set('activeScale', scale)
  }

  const resetProgress = (): void => {
    if (window.confirm('Reset your keystroke score to zero? This cannot be undone.')) {
      window.api?.resetScore()
    }
  }

  return (
    <div className="w-screen h-screen bg-[#0f0f13] text-gray-100 flex flex-col font-sans relative overflow-hidden">
      {/* Background Orbs for Glassmorphism */}
      <div className="absolute top-[-100px] left-[-100px] w-96 h-96 bg-purple-600 rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse"></div>
      <div
        className="absolute bottom-[-100px] right-[-100px] w-96 h-96 bg-pink-600 rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse"
        style={{ animationDelay: '2s' }}
      ></div>

      {/* Header Tabs with Logo */}
      <div className="z-10 w-full px-6 pt-6 pb-2 flex flex-col items-center gap-4 border-b border-white/10 bg-black/20">
        <img
          src={logoUrl}
          alt="Typeimals Logo"
          className="h-32 w-auto drop-shadow-2xl rounded-2xl object-contain mt-2"
        />
        <div className="flex gap-6 w-full justify-center">
          <button
            onClick={() => setActiveTab('settings')}
            className={`pb-2 text-lg font-medium transition-colors ${activeTab === 'settings' ? 'text-white border-b-2 border-pink-500' : 'text-gray-500 hover:text-gray-300'}`}
          >
            Preferences
          </button>
          <button
            onClick={() => setActiveTab('tutorial')}
            className={`pb-2 text-lg font-medium transition-colors ${activeTab === 'tutorial' ? 'text-white border-b-2 border-pink-500' : 'text-gray-500 hover:text-gray-300'}`}
          >
            Tutorial
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="z-10 flex-1 p-6 overflow-y-auto">
        <PermissionCard />
        <AnimatePresence mode="wait">
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-xl">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                  Customization
                </h3>

                <div className="py-2">
                  <div className="mb-3">
                    <div className="font-medium text-white">Active Animal</div>
                    <div className="text-sm text-gray-400">Choose your typing companion</div>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {ANIMALS.map((animal) => (
                      <button
                        key={animal.id}
                        onClick={() => changeAnimal(animal.id)}
                        aria-pressed={activeAnimal === animal.id}
                        className={`flex flex-col items-center gap-1 rounded-xl p-2 text-xs font-medium transition-colors ${activeAnimal === animal.id ? 'bg-pink-500/30 ring-2 ring-pink-500 text-white' : 'bg-black/30 text-gray-400 hover:text-white hover:bg-black/50'}`}
                      >
                        <span
                          aria-hidden
                          className="block w-14 h-14"
                          style={{
                            backgroundImage: `url(${spriteUrl(animal.id)})`,
                            backgroundSize: '400% 100%',
                            backgroundPosition: '0 0',
                            backgroundRepeat: 'no-repeat'
                          }}
                        />
                        {animal.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-t border-white/5">
                  <div>
                    <div className="font-medium text-white">Size</div>
                    <div className="text-sm text-gray-400">Scale of the pet on your screen</div>
                  </div>
                  <div className="flex bg-black/40 rounded-lg p-1">
                    <button
                      onClick={() => changeScale('small')}
                      className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${activeScale === 'small' ? 'bg-pink-500 text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                      Small
                    </button>
                    <button
                      onClick={() => changeScale('medium')}
                      className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${activeScale === 'medium' ? 'bg-pink-500 text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                      Med
                    </button>
                    <button
                      onClick={() => changeScale('large')}
                      className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${activeScale === 'large' ? 'bg-pink-500 text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                      Large
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-xl">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                  Application
                </h3>

                <div className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium text-white">Always on Top</div>
                    <div className="text-sm text-gray-400">
                      Keep the pet visible above other windows
                    </div>
                  </div>
                  <Toggle label="Always on top" active={alwaysOnTop} onClick={toggleAlwaysOnTop} />
                </div>
              </div>

              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-xl">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                  Danger Zone
                </h3>
                <div className="flex items-center justify-between py-2">
                  <div>
                    <div className="font-medium text-red-400">Reset Progress</div>
                    <div className="text-sm text-gray-400">
                      Set your keystroke score back to zero
                    </div>
                  </div>
                  <motion.button
                    onClick={resetProgress}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-lg font-medium border border-red-500/50 transition-colors"
                  >
                    Reset
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'tutorial' && (
            <motion.div
              key="tutorial"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 shadow-xl"
            >
              <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent mb-4">
                How to Play
              </h2>
              <p className="text-gray-300 leading-relaxed mb-4">
                Typeimals lives on your screen while you work. As you type in any application across
                your computer, your pet types along with you!
              </p>
              <ul className="list-disc list-inside text-gray-300 space-y-2">
                <li>Every keystroke earns you points.</li>
                <li>Typing faster (higher WPM) triggers aggressive typing animations.</li>
                <li>You can drag your pet around by clicking on its body.</li>
              </ul>
              <h3 className="text-lg font-semibold text-white mt-6 mb-2">
                Your typing stays private
              </h3>
              <p className="text-gray-300 leading-relaxed">
                Typeimals never records, saves or sends what you type. Each key press only adds one
                to your score and sets your typing speed; which key it was is ignored. The app has
                no tracking and never connects to the internet.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Toggle({
  label,
  active,
  onClick
}: {
  label: string
  active: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={label}
      onClick={onClick}
      className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${active ? 'bg-pink-500' : 'bg-gray-700'}`}
    >
      <motion.div
        layout
        className="w-4 h-4 bg-white rounded-full shadow-sm"
        animate={{ x: active ? 24 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  )
}
