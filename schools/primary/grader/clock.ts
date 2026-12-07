/**
 * A fake clock for running a Scratch project deterministically.
 *
 * The VM reads time from exactly two places: `Date.now()` (frame timing, the
 * `wait` block, the sequencer's per-frame work budget) and `setTimeout`
 * (`say … for … seconds`, `think … for … seconds`). Replacing both makes a run
 * independent of how busy the machine is: the same project and the same
 * scenario produce the same observation, frame for frame.
 *
 * ## Why every read advances the clock a little
 *
 * The sequencer keeps running threads until 75% of a frame has elapsed. A
 * clock that only moves between frames would never let that budget run out,
 * and a learner's `forever` loop with nothing visual in it would spin the
 * grader forever. Advancing by `TICK_MS` on every read bounds one frame to a
 * fixed number of reads — deterministic, and finite.
 *
 * ## Why this is installed globally
 *
 * The VM calls the globals; there is no seam to inject a clock. Installing
 * them is therefore only safe in a process that does nothing else, which is
 * why the grader runs in its own worker thread and never in a request handler.
 */

export const FRAME_MS = 1000 / 30;
const TICK_MS = 0.01;

interface Timer {
  id: number;
  due: number;
  callback: () => void;
  interval: number | null;
}

export class FakeClock {
  private now = 0;
  private nextId = 1;
  private timers = new Map<number, Timer>();

  read(): number {
    this.now += TICK_MS;
    return this.now;
  }

  /** Move to the start of frame `index` and fire every timer due by then. */
  advanceToFrame(index: number): void {
    const target = index * FRAME_MS;
    if (target > this.now) this.now = target;
    this.fireDue();
  }

  private fireDue(): void {
    for (;;) {
      let next: Timer | null = null;
      for (const t of this.timers.values()) {
        if (t.due <= this.now && (next === null || t.due < next.due)) next = t;
      }
      if (next === null) return;
      if (next.interval === null) {
        this.timers.delete(next.id);
      } else {
        next.due += Math.max(next.interval, FRAME_MS);
      }
      next.callback();
    }
  }

  setTimeout(callback: () => void, ms = 0): number {
    const id = this.nextId++;
    this.timers.set(id, { id, due: this.now + Math.max(0, ms), callback, interval: null });
    return id;
  }

  setInterval(callback: () => void, ms = 0): number {
    const id = this.nextId++;
    this.timers.set(id, { id, due: this.now + Math.max(0, ms), callback, interval: Math.max(0, ms) });
    return id;
  }

  clear(id: unknown): void {
    if (typeof id === "number") this.timers.delete(id);
  }

  /**
   * Replace the global time sources with this clock. Returns the function that
   * puts the originals back.
   */
  install(): () => void {
    const g = globalThis as unknown as Record<string, unknown>;
    const saved = {
      now: Date.now,
      setTimeout: g.setTimeout,
      clearTimeout: g.clearTimeout,
      setInterval: g.setInterval,
      clearInterval: g.clearInterval,
    };
    Date.now = () => this.read();
    g.setTimeout = (cb: () => void, ms?: number) => this.setTimeout(cb, ms);
    g.clearTimeout = (id: unknown) => this.clear(id);
    g.setInterval = (cb: () => void, ms?: number) => this.setInterval(cb, ms);
    g.clearInterval = (id: unknown) => this.clear(id);
    return () => {
      Date.now = saved.now;
      g.setTimeout = saved.setTimeout;
      g.clearTimeout = saved.clearTimeout;
      g.setInterval = saved.setInterval;
      g.clearInterval = saved.clearInterval;
    };
  }
}
