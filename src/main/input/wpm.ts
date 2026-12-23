// Rolling words-per-minute estimate from keystroke timestamps.
// A "word" is the standard 5 keystrokes.

export const WPM_WINDOW_MS = 60_000

export class WpmTracker {
  private timestamps: number[] = []

  constructor(private readonly windowMs: number = WPM_WINDOW_MS) {}

  /** Record a keystroke at `now` and return the current WPM. */
  record(now: number): number {
    this.timestamps.push(now)
    return this.current(now)
  }

  /** WPM at `now` without recording a keystroke. */
  current(now: number): number {
    const cutoff = now - this.windowMs
    let drop = 0
    while (drop < this.timestamps.length && this.timestamps[drop] < cutoff) drop++
    if (drop) this.timestamps.splice(0, drop)
    const perMinute = this.timestamps.length * (60_000 / this.windowMs)
    return Math.round(perMinute / 5)
  }

  reset(): void {
    this.timestamps = []
  }
}
