import { describe, expect, it } from 'vitest'
import {
  AGGRESSIVE_WPM,
  AnimationState,
  CALM_DOWN_MS,
  Frame,
  IDLE_AFTER_MS,
  STARTING_MS,
  TYPING_FRAME_MS,
  createAnimation,
  keystroke,
  tick
} from '../../src/renderer/src/game/animation'

describe('animation state machine', () => {
  it('starts idle on the idle frame', () => {
    const { model, frame } = tick(createAnimation(0), 0)
    expect(model.state).toBe(AnimationState.IDLE)
    expect(frame).toBe(Frame.IDLE)
  })

  it('shows the starting pose on the first key after idle', () => {
    const m = keystroke(createAnimation(0), 10, 1000)
    const { model, frame } = tick(m, 1010)
    expect(model.state).toBe(AnimationState.STARTING)
    expect(frame).toBe(Frame.STARTING)
  })

  it('moves from starting to typing after a moment', () => {
    let m = keystroke(createAnimation(0), 10, 1000)
    m = tick(m, 1000 + STARTING_MS).model
    expect(m.state).toBe(AnimationState.TYPING)
  })

  it('alternates between the two typing poses', () => {
    let m = keystroke(createAnimation(0), 10, 0)
    m = tick(m, STARTING_MS).model
    const seen = new Set<number>()
    for (let t = STARTING_MS; t < STARTING_MS + TYPING_FRAME_MS * 4; t += TYPING_FRAME_MS) {
      m = keystroke(m, 10, t)
      const r = tick(m, t)
      m = r.model
      seen.add(r.frame)
    }
    expect([...seen].sort()).toEqual([Frame.STARTING, Frame.TYPING])
  })

  it(`pounds the keys above ${AGGRESSIVE_WPM} WPM`, () => {
    const m = keystroke(createAnimation(0), AGGRESSIVE_WPM + 1, 500)
    const { model, frame } = tick(m, 510)
    expect(model.state).toBe(AnimationState.AGGRESSIVE)
    expect(frame).toBe(Frame.AGGRESSIVE)
  })

  it(`does not count exactly ${AGGRESSIVE_WPM} WPM as aggressive`, () => {
    const m = keystroke(createAnimation(0), AGGRESSIVE_WPM, 500)
    expect(m.state).not.toBe(AnimationState.AGGRESSIVE)
  })

  it('calms down from aggressive to typing after a short pause', () => {
    let m = keystroke(createAnimation(0), 100, 0)
    m = tick(m, CALM_DOWN_MS + 1).model
    expect(m.state).toBe(AnimationState.TYPING)
  })

  it('goes back to idle when typing stops', () => {
    let m = keystroke(createAnimation(0), 30, 0)
    m = tick(m, 200).model
    const { model, frame } = tick(m, IDLE_AFTER_MS + 1)
    expect(model.state).toBe(AnimationState.IDLE)
    expect(frame).toBe(Frame.IDLE)
  })

  it('does not mutate the model it is given', () => {
    const start = createAnimation(0)
    const copy = { ...start }
    keystroke(start, 100, 10)
    tick(start, 10)
    expect(start).toEqual(copy)
  })
})
