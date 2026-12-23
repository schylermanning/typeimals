// Rolling words-per-minute estimate from keystroke timestamps.
// A "word" is the standard 5 keystrokes.
// The window is short so a burst of fast typing shows up within seconds;
// a one-minute window needed a full minute of fast typing to reach 60 WPM.

export const WPM_WINDOW_MS = 5_000
const MIN_SPAN_MS = 2_000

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
    if (this.timestamps.length === 0) return 0
    // Rate over the time actually covered, so speed shows up before the
    // window has filled. A floor keeps a handful of quick keys from spiking it.
    const span = Math.min(this.windowMs, Math.max(MIN_SPAN_MS, now - this.timestamps[0]))
    const perMinute = this.timestamps.length * (60_000 / span)
    return Math.round(perMinute / 5)
  }

  reset(): void {
    this.timestamps = []
  }
}
