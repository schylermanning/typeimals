import { _electron as electron, ElectronApplication, Page, expect } from '@playwright/test'
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// What the main process exposes when TYPEIMALS_E2E=1 (see src/main/index.ts)
interface Bridge {
  __typeimalsTest: {
    recordKeystroke: () => void
    openSettings: () => void
  }
}

export const ROOT = resolve(__dirname, '../..')
export const ANIMALS = ['bear', 'cat', 'dog', 'fish', 'hedgehog', 'raccoon'] as const

export interface Launched {
  app: ElectronApplication
  pet: Page
  settings: Page | undefined
  userData: string
}

export function freshUserData(initialConfig?: Record<string, unknown>): string {
  const dir = mkdtempSync(join(tmpdir(), 'typeimals-e2e-'))
  if (initialConfig) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'config.json'), JSON.stringify(initialConfig))
  }
  return dir
}

/** Launch the built app with its own settings folder, so tests never touch real data. */
export async function launch(userData: string = freshUserData()): Promise<Launched> {
  const app = await electron.launch({
    args: [ROOT, `--user-data-dir=${userData}`],
    cwd: ROOT,
    env: { ...process.env, TYPEIMALS_E2E: '1' }
  })
  const pet = await waitForWindow(app, (url) => !url.includes('#settings'))
  await pet.waitForSelector('canvas[data-animal]')
  const settings = app.windows().find((w) => w.url().includes('#settings'))
  return { app, pet, settings, userData }
}

export async function waitForWindow(
  app: ElectronApplication,
  match: (url: string) => boolean
): Promise<Page> {
  for (let i = 0; i < 100; i++) {
    const win = app.windows().find((w) => match(w.url()))
    if (win) return win
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('window did not open')
}

/** Open the settings window from the main process, as the tray menu does. */
export async function openSettings(l: Launched): Promise<Page> {
  if (l.settings && !l.settings.isClosed()) return l.settings
  // The tray menu isn't scriptable, so call what its "Settings" item calls.
  await l.app.evaluate(() => (globalThis as unknown as Bridge).__typeimalsTest.openSettings())
  l.settings = await waitForWindow(l.app, (url) => url.includes('#settings'))
  return l.settings
}

/** Simulate typing: `count` keystrokes, `gapMs` apart, through the real counting code. */
export async function type(l: Launched, count: number, gapMs: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await l.app.evaluate(() => {
      const t = (globalThis as unknown as Bridge).__typeimalsTest
      t.recordKeystroke()
    })
    if (gapMs) await new Promise((r) => setTimeout(r, gapMs))
  }
}

/** Simulate a burst of very fast typing (high WPM) in one go. */
export async function typeFast(l: Launched, count: number): Promise<void> {
  await l.app.evaluate((_e, n) => {
    const t = (globalThis as unknown as Bridge).__typeimalsTest
    for (let i = 0; i < n; i++) t.recordKeystroke()
  }, count)
}

export async function petState(pet: Page): Promise<string | undefined> {
  return pet
    .locator('canvas')
    .getAttribute('data-state')
    .then((s) => s ?? undefined)
}

export async function expectPetState(pet: Page, state: string): Promise<void> {
  await expect(pet.locator('canvas')).toHaveAttribute('data-state', state, { timeout: 3000 })
}

export async function petBounds(l: Launched): Promise<{ width: number; height: number }> {
  return l.app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows().find(
      (w) => !w.webContents.getURL().includes('#settings')
    )!
    return win.getBounds()
  })
}
