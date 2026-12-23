import { uIOhook } from 'uiohook-napi'
import { BrowserWindow } from 'electron'
import { WpmTracker } from './wpm'

// Privacy note: this hook only counts keydown events and their timing.
// Which key was pressed is never read, stored, or sent to the renderer.

export interface KeystrokeEvent {
  count: number
  wpm: number
}

let isHookActive = false
let listenerAttached = false
let keystrokeCount = 0
let target: BrowserWindow | null = null
let onCountChange: ((count: number) => void) | undefined
const wpmTracker = new WpmTracker()

/** Set where keystroke events go and the starting score. Does not start listening. */
export function initKeystrokes(
  window: BrowserWindow,
  initialCount: number,
  onChange?: (count: number) => void
): void {
  target = window
  keystrokeCount = initialCount
  onCountChange = onChange
}

/** Count one keystroke and tell the pet window. Called by the OS hook (and by e2e tests). */
export function recordKeystroke(now: number = Date.now()): KeystrokeEvent {
  keystrokeCount++
  const event: KeystrokeEvent = { count: keystrokeCount, wpm: wpmTracker.record(now) }
  onCountChange?.(keystrokeCount)
  if (target && !target.isDestroyed()) target.webContents.send('on-keystroke', event)
  return event
}

/** Start the global keyboard listener. Returns false if the OS refused (no permission). */
export function startKeyboardHook(): boolean {
  if (isHookActive) return true
  if (!listenerAttached) {
    listenerAttached = true
    uIOhook.on('keydown', () => recordKeystroke())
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
  wpmTracker.reset()
}

export function teardownKeyboardHook(): void {
  if (isHookActive) {
    uIOhook.stop()
    isHookActive = false
  }
}
