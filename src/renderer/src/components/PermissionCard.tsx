import { useEffect, useState } from 'react'
import type { PermissionStatus } from '../../../preload'

// Shown in the settings window until the global keyboard listener is running.
// On macOS that means walking the user through the Accessibility permission.
export function PermissionCard(): React.JSX.Element | null {
  const [status, setStatus] = useState<PermissionStatus | null>(null)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    window.api?.getPermissionStatus().then(setStatus)
    return window.api?.onPermissionChange(setStatus)
  }, [])

  if (!status || status.hookActive) return null

  const isMac = status.platform === 'darwin'

  // Permission is granted but the listener still could not start:
  // macOS sometimes only applies the change after a restart.
  if (status.granted) {
    return (
      <Card title="Almost there">
        <p>
          Keyboard access is turned on, but Typeimals could not start listening yet. Restarting the
          app usually fixes this.
        </p>
        <button className={primaryButton} onClick={() => window.api?.relaunch()}>
          Restart Typeimals
        </button>
      </Card>
    )
  }

  if (!isMac) {
    return (
      <Card title="Typeimals can't see your typing">
        <p>The keyboard listener could not start on this system. Try restarting the app.</p>
        <button className={primaryButton} onClick={() => window.api?.relaunch()}>
          Restart Typeimals
        </button>
      </Card>
    )
  }

  return (
    <Card title="Let Typeimals see your typing">
      <p>
        To type along with you, your pet needs macOS <strong>Accessibility</strong> access, the only
        way macOS lets an app notice typing in other apps.
      </p>
      <p className="text-sm text-gray-300">
        <strong>We never record what you type.</strong> Typeimals ignores which key you pressed,
        keeps only a running count and your typing speed, and never connects to the internet.
      </p>
      <ol className="list-decimal list-inside space-y-1 text-gray-300">
        <li>Click the button below to open System Settings.</li>
        <li>
          Turn on the switch next to <strong>{status.fromSource ? 'Electron' : 'Typeimals'}</strong>
          {status.fromSource
            ? '. You are running Typeimals from its source folder, so macOS lists it as Electron (or as the terminal you started it from).'
            : '.'}
        </li>
        <li>Come back here. Your pet starts typing as soon as access is on.</li>
      </ol>
      <p className="text-sm text-gray-400">
        Switch already on? It may belong to an older copy of the app. Select it, remove it with the
        minus button, then click the button below again to add this copy.
      </p>
      <div className="flex items-center gap-3">
        <button
          className={primaryButton}
          onClick={() => {
            window.api?.openAccessibilitySettings()
            setOpened(true)
          }}
        >
          Open System Settings
        </button>
        {opened && <span className="text-sm text-gray-400 animate-pulse">Waiting for access…</span>}
      </div>
    </Card>
  )
}

const primaryButton =
  'self-start bg-pink-500 hover:bg-pink-400 text-white px-4 py-2 rounded-lg font-medium transition-colors'

function Card({
  title,
  children
}: {
  title: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-col gap-3 rounded-2xl border border-pink-500/50 bg-pink-500/10 p-5 text-gray-200 shadow-xl"
    >
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      {children}
    </div>
  )
}
