// Pure animation state machine: no DOM, no timers, so it can be unit tested.

export enum AnimationState {
  IDLE = 0,
  STARTING = 1,
  TYPING = 2,
  AGGRESSIVE = 3
}

/** Frame index in the sprite sheet for each pose. */
export const Frame = { IDLE: 0, STARTING: 1, TYPING: 2, AGGRESSIVE: 3 } as const

export const AGGRESSIVE_WPM = 60 // above this, the pet pounds the keys
export const IDLE_AFTER_MS = 1000 // no keys for this long: back to idle
export const CALM_DOWN_MS = 500 // no keys for this long: aggressive -> typing
export const STARTING_MS = 120 // how long the "starting to type" pose shows
export const TYPING_FRAME_MS = 150 // how often typing alternates its two poses

export interface AnimationModel {
  state: AnimationState
  lastKeyAt: number
  stateSince: number
  typingAlt: boolean
  lastSwitchAt: number
}

export function createAnimation(now: number): AnimationModel {
  return {
    state: AnimationState.IDLE,
    lastKeyAt: -Infinity,
    stateSince: now,
    typingAlt: false,
    lastSwitchAt: now
  }
}

function enter(m: AnimationModel, state: AnimationState, now: number): AnimationModel {
  return m.state === state ? m : { ...m, state, stateSince: now }
}

/** A key was pressed; `wpm` is the current words-per-minute estimate. */
export function keystroke(m: AnimationModel, wpm: number, now: number): AnimationModel {
  const next = { ...m, lastKeyAt: now }
  if (wpm > AGGRESSIVE_WPM) return enter(next, AnimationState.AGGRESSIVE, now)
  if (m.state === AnimationState.IDLE) return enter(next, AnimationState.STARTING, now)
  if (m.state === AnimationState.STARTING) return next
  return enter(next, AnimationState.TYPING, now)
}

/** Advance time; returns the updated model and the sprite frame to draw. */
export function tick(m: AnimationModel, now: number): { model: AnimationModel; frame: number } {
  let model = m
  const sinceKey = now - model.lastKeyAt

  if (sinceKey > IDLE_AFTER_MS) {
    model = enter(model, AnimationState.IDLE, now)
  } else if (model.state === AnimationState.AGGRESSIVE && sinceKey > CALM_DOWN_MS) {
    model = enter(model, AnimationState.TYPING, now)
  } else if (model.state === AnimationState.STARTING && now - model.stateSince >= STARTING_MS) {
    model = enter(model, AnimationState.TYPING, now)
  }

  switch (model.state) {
    case AnimationState.IDLE:
      return { model, frame: Frame.IDLE }
    case AnimationState.STARTING:
      return { model, frame: Frame.STARTING }
    case AnimationState.AGGRESSIVE:
      return { model, frame: Frame.AGGRESSIVE }
    case AnimationState.TYPING: {
      if (now - model.lastSwitchAt >= TYPING_FRAME_MS) {
        model = { ...model, typingAlt: !model.typingAlt, lastSwitchAt: now }
      }
      return { model, frame: model.typingAlt ? Frame.TYPING : Frame.STARTING }
    }
  }
}
