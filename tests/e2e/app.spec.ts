import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  ANIMALS,
  Launched,
  expectPetState,
  freshUserData,
  launch,
  openSettings,
  petBounds,
  type,
  typeFast
} from './helpers'

let l: Launched

test.afterEach(async () => {
  await l?.app.close()
})

test('launches with the pet window and starts idle', async () => {
  l = await launch()
  await expect(l.pet.locator('canvas')).toHaveAttribute('data-animal', 'dog')
  await expectPetState(l.pet, 'idle')
  await expect(l.pet.getByTestId('score')).toHaveText('00000000')
})

test('shows keyboard-access help only while the listener is not running', async () => {
  l = await launch()
  const status = await l.app.evaluate(({ systemPreferences }) => ({
    platform: process.platform,
    trusted: process.platform !== 'darwin' || systemPreferences.isTrustedAccessibilityClient(false)
  }))
  const settings = await openSettings(l)
  const card = settings.getByRole('alert')
  if (status.platform === 'darwin' && !status.trusted) {
    await expect(card).toContainText('Let Typeimals see your typing')
    await expect(card.getByRole('button', { name: 'Open System Settings' })).toBeVisible()
    // Tests run the app from source, so the card must point at the Electron switch.
    await expect(card).toContainText('Turn on the switch next to Electron')
    await expect(card).toContainText('We never record what you type')
  } else {
    await settings.waitForTimeout(500)
    await expect(settings.getByText('Let Typeimals see your typing')).toHaveCount(0)
  }
})

test('tells you in the tutorial that typing is never recorded', async () => {
  l = await launch()
  const settings = await openSettings(l)
  await settings.getByRole('button', { name: 'Tutorial' }).click()
  await expect(settings.getByText('Your typing stays private')).toBeVisible()
  await expect(settings.getByText(/never records, saves or sends what you type/)).toBeVisible()
})

test('animates through starting, typing, aggressive and back to idle', async () => {
  l = await launch()
  await type(l, 1, 0)
  await expectPetState(l.pet, 'starting')
  await type(l, 6, 120)
  await expectPetState(l.pet, 'typing')
  await typeFast(l, 400) // well over 60 WPM
  await expectPetState(l.pet, 'aggressive')
  await expectPetState(l.pet, 'idle') // stops after about a second without keys
})

test('counts keystrokes on the score display', async () => {
  l = await launch()
  await typeFast(l, 42)
  await expect(l.pet.getByTestId('score')).toHaveText('00000042')
})

for (const animal of ANIMALS) {
  test(`${animal}: can be picked in settings and types`, async () => {
    l = await launch()
    const settings = await openSettings(l)
    await settings.getByRole('button', { name: new RegExp(`^${animal}$`, 'i') }).click()
    await expect(l.pet.locator('canvas')).toHaveAttribute('data-animal', animal)

    await expectPetState(l.pet, 'idle')
    await l.pet.screenshot({
      path: `test-results/animals/${animal}-idle.png`,
      omitBackground: true
    })
    await type(l, 3, 60)
    await expect(l.pet.locator('canvas')).toHaveAttribute('data-state', /starting|typing/)
    await typeFast(l, 400)
    await expectPetState(l.pet, 'aggressive')
    await l.pet.screenshot({
      path: `test-results/animals/${animal}-aggressive.png`,
      omitBackground: true
    })

    // The canvas actually has the animal drawn on it (not blank).
    const drawn = await l.pet.evaluate(() => {
      const c = document.querySelector('canvas')!
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++
      return n / (c.width * c.height)
    })
    expect(drawn).toBeGreaterThan(0.2)
  })
}

test('resizes the pet window for small, medium and large', async () => {
  l = await launch()
  const settings = await openSettings(l)
  const widths: Record<string, number> = {}
  for (const [label, key] of [
    ['Small', 'small'],
    ['Med', 'medium'],
    ['Large', 'large']
  ]) {
    await settings.getByRole('button', { name: label, exact: true }).click()
    await expect.poll(async () => (await petBounds(l)).width).not.toBe(widths.prev)
    widths[key] = (await petBounds(l)).width
    widths.prev = widths[key]
  }
  expect(widths.small).toBeLessThan(widths.medium)
  expect(widths.medium).toBeLessThan(widths.large)
})

test('reset sets the score back to zero', async () => {
  l = await launch()
  await typeFast(l, 25)
  await expect(l.pet.getByTestId('score')).toHaveText('00000025')
  const settings = await openSettings(l)
  settings.once('dialog', (d) => d.accept())
  await settings.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(l.pet.getByTestId('score')).toHaveText('00000000')
  // and typing continues from zero, not from the old score
  await typeFast(l, 3)
  await expect(l.pet.getByTestId('score')).toHaveText('00000003')
})

test('cancelling reset keeps the score', async () => {
  l = await launch()
  await typeFast(l, 7)
  const settings = await openSettings(l)
  settings.once('dialog', (d) => d.dismiss())
  await settings.getByRole('button', { name: 'Reset', exact: true }).click()
  await settings.waitForTimeout(300)
  await expect(l.pet.getByTestId('score')).toHaveText('00000007')
})

test('remembers score, animal, size and position across restarts', async () => {
  const userData = freshUserData()
  l = await launch(userData)
  const settings = await openSettings(l)
  await settings.getByRole('button', { name: /^cat$/i }).click()
  await settings.getByRole('button', { name: 'Small', exact: true }).click()
  await typeFast(l, 12)
  await l.app.evaluate(({ BrowserWindow }) => {
    const pet = BrowserWindow.getAllWindows().find(
      (w) => !w.webContents.getURL().includes('#settings')
    )!
    pet.setPosition(120, 140)
    pet.emit('moved')
  })
  await l.app.close()

  l = await launch(userData)
  await expect(l.pet.locator('canvas')).toHaveAttribute('data-animal', 'cat')
  await expect(l.pet.getByTestId('score')).toHaveText('00000012')
  const bounds = await l.app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()
      .find((w) => !w.webContents.getURL().includes('#settings'))!
      .getBounds()
  )
  expect(bounds.width).toBeLessThan(200)
  expect([bounds.x, bounds.y]).toEqual([120, 140])
})

test('moves an old "racoon" setting to the raccoon', async () => {
  l = await launch(freshUserData({ activeAnimal: 'racoon' }))
  await expect(l.pet.locator('canvas')).toHaveAttribute('data-animal', 'raccoon')
})

test('falls back to the dog for an unknown saved animal', async () => {
  l = await launch(freshUserData({ activeAnimal: 'dragon' }))
  await expect(l.pet.locator('canvas')).toHaveAttribute('data-animal', 'dog')
})

test('ignores invalid settings sent from a window', async () => {
  l = await launch()
  await l.pet.evaluate(() => {
    window.api.store.set('activeScale', 'gigantic')
    window.api.store.set('score', 999999)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(window.api.store.set as any)('somethingElse', true)
  })
  await l.pet.waitForTimeout(300)
  const config = JSON.parse(readFileSync(join(l.userData, 'config.json'), 'utf8'))
  expect(config.activeScale).toBe('large')
  expect(config.score).not.toBe(999999)
  expect(config.somethingElse).toBeUndefined()
})

test('never sends key identities to the pet window', async () => {
  l = await launch()
  await l.pet.evaluate(() => {
    const w = window as unknown as { received: unknown[] }
    w.received = []
    window.api.onKeystroke((data) => w.received.push(data))
  })
  await type(l, 3, 20)
  const received = await l.pet.evaluate(
    () => (window as unknown as { received: object[] }).received
  )
  expect(received).toHaveLength(3)
  for (const event of received) expect(Object.keys(event).sort()).toEqual(['count', 'wpm'])
})
