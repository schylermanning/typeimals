import { uIOhook } from 'uiohook-napi'
import { BrowserWindow } from 'electron'

// Privacy note: this hook only counts keydown events and their timing.
// Which key was pressed is never read, stored, or sent to the renderer.

export interface KeystrokeEvent {
  count: number
  wpm: number
}

let isHookActive = false
let listenerAttached = false
let keystrokeCount = 0
let keyTimestamps: number[] = []

export function setupKeyboardHook(
  mainWindow: BrowserWindow,
  initialCount: number = 0,
  onCountChange?: (count: number) => void
): boolean {
  if (isHookActive) return true
  if (!listenerAttached) keystrokeCount = initialCount

  if (!listenerAttached) {
    listenerAttached = true
    uIOhook.on('keydown', () => {
      keystrokeCount++
      const now = Date.now()

      // Rolling one-minute window for the WPM estimate
      keyTimestamps.push(now)
      keyTimestamps = keyTimestamps.filter((t) => now - t <= 60000)

      // WPM estimate: keystrokes per minute / 5 (standard "word" length)
      const wpm = Math.round(keyTimestamps.length / 5)

      onCountChange?.(keystrokeCount)

      if (!mainWindow.isDestroyed()) {
        const event: KeystrokeEvent = { count: keystrokeCount, wpm }
        mainWindow.webContents.send('on-keystroke', event)
      }
    })
  }

  try {
    uIOhook.start()
    isHookActive = true
  } catch (e) {
    // On macOS this fails until the app is granted Accessibility permission.
    console.error('Keyboard hook failed to start (missing Accessibility permission?)', e)
  }
  return isHookActive
}

export function isKeyboardHookActive(): boolean {
  return isHookActive
}

export function getKeystrokeCount(): number {
  return keystrokeCount
}

export function resetKeystrokeCount(): void {
  keystrokeCount = 0
  keyTimestamps = []
}

export function teardownKeyboardHook(): void {
  if (isHookActive) {
    uIOhook.stop()
    isHookActive = false
  }
}
