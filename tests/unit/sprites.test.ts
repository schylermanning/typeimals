import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { describe, expect, it } from 'vitest'

const ANIMALS_DIR = join(__dirname, '../../src/renderer/src/assets/animals')
const FRAME_FILES = ['1-idle.png', '2-starting.png', '3-typing.png', '4-aggressive.png']

// The animal ids registered in the app (kept in sync with game/animals.ts)
const registry = readFileSync(join(__dirname, '../../src/renderer/src/game/animals.ts'), 'utf8')
const registeredIds = [...registry.matchAll(/id: '([a-z]+)'/g)].map((m) => m[1])

const folders = readdirSync(ANIMALS_DIR).filter((f) => statSync(join(ANIMALS_DIR, f)).isDirectory())

function load(path: string): PNG {
  return PNG.sync.read(readFileSync(path))
}

function alphaAt(png: PNG, x: number, y: number): number {
  return png.data[(png.width * y + x) * 4 + 3]
}

describe('animal registry', () => {
  it('lists six animals', () => {
    expect(registeredIds).toEqual(['bear', 'cat', 'dog', 'fish', 'hedgehog', 'raccoon'])
  })

  it('has a sprite folder for every animal and no extra folders', () => {
    expect(folders.sort()).toEqual([...registeredIds].sort())
  })
})

describe.each(registeredIds)('%s sprites', (id) => {
  const sheet = load(join(ANIMALS_DIR, id, 'spritesheet.png'))
  const frames = FRAME_FILES.map((f) => load(join(ANIMALS_DIR, id, 'frames', f)))

  it('has a sheet made of four equal frames', () => {
    expect(sheet.width % 4).toBe(0)
    expect(sheet.width / 4).toBe(frames[0].width)
    expect(sheet.height).toBe(frames[0].height)
  })

  it('uses the same frame size as every other animal', () => {
    const dog = load(join(ANIMALS_DIR, 'dog', 'spritesheet.png'))
    expect([sheet.width, sheet.height]).toEqual([dog.width, dog.height])
  })

  it('matches its separate frame files', () => {
    const fw = frames[0].width
    frames.forEach((frame, i) => {
      for (const [x, y] of [
        [fw / 2, frame.height / 2],
        [fw / 3, frame.height - 30]
      ]) {
        const sx = Math.floor(i * fw + x)
        const sy = Math.floor(y)
        expect(alphaAt(sheet, sx, sy)).toBe(alphaAt(frame, Math.floor(x), sy))
      }
    })
  })

  it.each(FRAME_FILES.map((f, i) => [f, i] as const))(
    '%s has a transparent background and an opaque animal',
    (_name, i) => {
      const f = frames[i]
      // corners are paper that was removed
      expect(alphaAt(f, 0, 0)).toBe(0)
      expect(alphaAt(f, f.width - 1, 0)).toBe(0)
      // the middle of the frame is the animal's body
      expect(alphaAt(f, Math.floor(f.width / 2), Math.floor(f.height / 2))).toBe(255)
      // a reasonable share of the frame is drawn
      let opaque = 0
      for (let p = 3; p < f.data.length; p += 4) if (f.data[p] > 128) opaque++
      const share = opaque / (f.width * f.height)
      expect(share).toBeGreaterThan(0.25)
      expect(share).toBeLessThan(0.85)
    }
  )

  it('keeps the keyboard in the same place in every frame', () => {
    // the bottom-most drawn row (the keyboard's lower edge) should line up
    const bottoms = frames.map((f) => {
      for (let y = f.height - 1; y >= 0; y--) {
        for (let x = 0; x < f.width; x++) if (alphaAt(f, x, y) > 128) return y
      }
      return -1
    })
    expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThanOrEqual(2)
  })
})
