/** Why a run was refused without waiting. */
export type SlotDenial = "queue-full" | "owner-busy";

/**
 * Admission control for sandbox runs, kept free of Docker so it can be unit tested.
 * At most `maxRunning` runs execute at once, at most `maxQueued` wait behind them,
 * and one owner (a user) holds at most `maxPerOwner` places, running or waiting.
 * A full queue is refused immediately instead of growing without bound.
 */
export class RunSlots {
  private running = 0;
  private readonly waiting: Array<() => void> = [];
  private readonly owners = new Map<string, number>();

  constructor(
    readonly maxRunning: number,
    readonly maxQueued: number,
    readonly maxPerOwner: number,
  ) {}

  /** A denial right away, or a promise of a release function once a slot is free. Call release exactly once. */
  acquire(owner: string): SlotDenial | Promise<() => void> {
    const held = this.owners.get(owner) ?? 0;
    if (held >= this.maxPerOwner) return "owner-busy";
    if (this.running >= this.maxRunning && this.waiting.length >= this.maxQueued) return "queue-full";

    this.owners.set(owner, held + 1);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const left = (this.owners.get(owner) ?? 1) - 1;
      if (left > 0) this.owners.set(owner, left);
      else this.owners.delete(owner);
      this.running -= 1;
      this.waiting.shift()?.();
    };

    if (this.running < this.maxRunning) {
      this.running += 1;
      return Promise.resolve(release);
    }
    return new Promise((resolve) =>
      this.waiting.push(() => {
        this.running += 1;
        resolve(release);
      }),
    );
  }

  get stats(): { running: number; queued: number } {
    return { running: this.running, queued: this.waiting.length };
  }
}
