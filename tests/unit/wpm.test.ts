import { describe, expect, it } from 'vitest'
import { WpmTracker } from '../../src/main/input/wpm'

describe('WpmTracker', () => {
  it('starts at zero', () => {
    expect(new WpmTracker().current(0)).toBe(0)
  })

  it('counts five keystrokes as one word', () => {
    const t = new WpmTracker()
    let wpm = 0
    for (let i = 0; i < 5; i++) wpm = t.record(i * 100)
    expect(wpm).toBe(1)
  })

  it('reports 60 WPM for 300 keystrokes within a minute', () => {
    const t = new WpmTracker()
    let wpm = 0
    for (let i = 0; i < 300; i++) wpm = t.record(i * 200)
    expect(wpm).toBe(60)
  })

  it('forgets keystrokes older than the window', () => {
    const t = new WpmTracker()
    for (let i = 0; i < 50; i++) t.record(i)
    expect(t.current(1_000)).toBe(10)
    expect(t.current(61_000)).toBe(0)
  })

  it('can be reset', () => {
    const t = new WpmTracker()
    for (let i = 0; i < 50; i++) t.record(i)
    t.reset()
    expect(t.current(100)).toBe(0)
  })

  it('scales a shorter window up to a per-minute rate', () => {
    const t = new WpmTracker(10_000)
    let wpm = 0
    for (let i = 0; i < 50; i++) wpm = t.record(i * 100)
    expect(wpm).toBe(60) // 50 keys in 10 s = 300 keys/min = 60 WPM
  })
})
