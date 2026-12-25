import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { workerClient } from "./workerClient";

/** A worker that doubles numbers, answers when told to and can crash. */
class FakeWorker {
  static made: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  terminated = false;
  readonly asked: { id: number; request: number }[] = [];
  constructor() {
    FakeWorker.made.push(this);
  }
  postMessage(message: { id: number; request: number }): void {
    this.asked.push(message);
  }
  answer(): void {
    const { id, request } = this.asked.shift()!;
    this.onmessage?.({ data: request < 0 ? { id, error: "negative" } : { id, result: request * 2 } });
  }
  terminate(): void {
    this.terminated = true;
  }
}
const client = () => workerClient<number, number>(() => new FakeWorker() as unknown as Worker);

describe("worker client", () => {
  beforeEach(() => {
    FakeWorker.made = [];
    vi.useFakeTimers();
  });
  afterEach(() => void vi.useRealTimers());

  it("uses one worker for all calls and matches the answers", async () => {
    const { run } = client();
    expect(FakeWorker.made).toHaveLength(0);
    const both = Promise.all([run(2), run(5)]);
    const [worker] = FakeWorker.made;
    worker!.answer();
    worker!.answer();
    await expect(both).resolves.toEqual([4, 10]);
    expect(FakeWorker.made).toHaveLength(1);
  });

  it("gives the worker back when it is idle, not while it works, and starts a new one later", async () => {
    const { run } = client();
    const first = run(1);
    vi.advanceTimersByTime(60_000);
    expect(FakeWorker.made[0]!.terminated).toBe(false);
    FakeWorker.made[0]!.answer();
    await first;
    vi.advanceTimersByTime(60_000);
    expect(FakeWorker.made[0]!.terminated).toBe(true);
    const second = run(3);
    FakeWorker.made[1]!.answer();
    await expect(second).resolves.toBe(6);
  });

  it("passes on what went wrong, and tells everybody when the worker crashes", async () => {
    const { run } = client();
    const failing = run(-1);
    FakeWorker.made[0]!.answer();
    await expect(failing).rejects.toThrow("negative");
    const lost = [run(1), run(2)];
    FakeWorker.made[0]!.onerror?.();
    for (const call of lost) await expect(call).rejects.toThrow("not available");
    expect(FakeWorker.made[0]!.terminated).toBe(true);
  });
});
