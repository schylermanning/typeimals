import { describe, expect, it } from 'vitest'
import { WpmTracker } from '../../src/main/input/wpm'
import { AGGRESSIVE_WPM } from '../../src/renderer/src/game/animation'

// Type `keys` keystrokes, one every `gapMs`, and return the last WPM reading.
function typeAt(t: WpmTracker, keys: number, gapMs: number, start = 0): number {
  let wpm = 0
  for (let i = 0; i < keys; i++) wpm = t.record(start + i * gapMs)
  return wpm
}

describe('WpmTracker', () => {
  it('starts at zero', () => {
    expect(new WpmTracker().current(0)).toBe(0)
  })

  it('counts five keystrokes as one word', () => {
    // 300 keys a minute is 60 WPM: one key every 200 ms
    const wpm = typeAt(new WpmTracker(), 30, 200)
    expect(Math.abs(wpm - 60)).toBeLessThanOrEqual(3)
  })

  it('reports 60 WPM for 300 keystrokes within a minute (one-minute window)', () => {
    expect(typeAt(new WpmTracker(60_000), 300, 200)).toBe(60)
  })

  it('passes the aggressive threshold within seconds of fast typing', () => {
    // 80 WPM is one key every 150 ms; type for 3 seconds
    expect(typeAt(new WpmTracker(), 20, 150)).toBeGreaterThan(AGGRESSIVE_WPM)
  })

  it('stays below the threshold for ordinary typing', () => {
    // 40 WPM is one key every 300 ms
    expect(typeAt(new WpmTracker(), 30, 300)).toBeLessThan(AGGRESSIVE_WPM)
  })

  it('does not spike on a handful of quick keys', () => {
    expect(typeAt(new WpmTracker(), 4, 30)).toBeLessThan(AGGRESSIVE_WPM)
  })

  it('drops back to zero soon after typing stops', () => {
    const t = new WpmTracker()
    typeAt(t, 40, 100)
    expect(t.current(4_000 + 6_000)).toBe(0)
  })

  it('can be reset', () => {
    const t = new WpmTracker()
    typeAt(t, 50, 10)
    t.reset()
    expect(t.current(100)).toBe(0)
  })
})
