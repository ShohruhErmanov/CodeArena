/** Frame times of the last seconds, without making garbage while it watches. */
export class FrameLog {
  private readonly times = new Float32Array(4096);
  private next = 0;
  private used = 0;

  constructor(private readonly seconds: number) {}

  add(ms: number): void {
    this.times[this.next] = ms;
    this.next = (this.next + 1) % this.times.length;
    this.used = Math.min(this.used + 1, this.times.length);
  }

  /** Mean rate and longest frame of the last `seconds` (at most those the log was made for). */
  over(seconds: number): { fps: number; mean: number; worst: number } {
    const limit = Math.min(seconds, this.seconds) * 1000;
    let sum = 0;
    let count = 0;
    let worst = 0;
    while (count < this.used && sum < limit) {
      const ms = this.times[(this.next - 1 - count + this.times.length) % this.times.length]!;
      sum += ms;
      count += 1;
      worst = Math.max(worst, ms);
    }
    return count === 0 ? { fps: 0, mean: 0, worst: 0 } : { fps: (count * 1000) / sum, mean: sum / count, worst };
  }
}
