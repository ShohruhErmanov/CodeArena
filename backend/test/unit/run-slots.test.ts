import { describe, expect, it } from "vitest";
import { RunSlots } from "../../src/modules/assessments/runner/run-slots.js";
import { DisabledCodeRunner, sandboxInput } from "../../src/modules/assessments/runner/code-runner.js";

/** Resolves an admission or fails the test if it was refused. */
async function admit(slots: RunSlots, owner: string): Promise<() => void> {
  const admission = slots.acquire(owner);
  if (typeof admission === "string") throw new Error(`refused: ${admission}`);
  return admission;
}

describe("RunSlots", () => {
  it("runs up to the limit at once and queues the rest in order", async () => {
    const slots = new RunSlots(2, 8, 1);
    const releaseA = await admit(slots, "a");
    await admit(slots, "b");
    const order: string[] = [];
    const c = (slots.acquire("c") as Promise<() => void>).then((release) => (order.push("c"), release));
    const d = (slots.acquire("d") as Promise<() => void>).then((release) => (order.push("d"), release));
    expect(slots.stats).toEqual({ running: 2, queued: 2 });

    releaseA();
    await c;
    expect(order).toEqual(["c"]);
    expect(slots.stats).toEqual({ running: 2, queued: 1 });
    void d;
  });

  it("refuses immediately when the queue is full instead of growing", async () => {
    const slots = new RunSlots(1, 2, 1);
    await admit(slots, "a");
    void slots.acquire("b");
    void slots.acquire("c");
    expect(slots.acquire("d")).toBe("queue-full");
    expect(slots.stats).toEqual({ running: 1, queued: 2 });
  });

  it("gives one owner one place, running or queued, until it is released", async () => {
    const slots = new RunSlots(2, 8, 1);
    const release = await admit(slots, "owner");
    expect(slots.acquire("owner")).toBe("owner-busy");

    const slotsFull = new RunSlots(1, 8, 1);
    await admit(slotsFull, "x");
    void slotsFull.acquire("queued-owner");
    expect(slotsFull.acquire("queued-owner")).toBe("owner-busy");

    release();
    const again = await admit(slots, "owner");
    again();
    expect(slots.stats).toEqual({ running: 0, queued: 0 });
  });

  it("ignores a second release of the same place", async () => {
    const slots = new RunSlots(1, 8, 2);
    const release = await admit(slots, "a");
    release();
    release();
    expect(slots.stats).toEqual({ running: 0, queued: 0 });
    await admit(slots, "a");
    expect(slots.stats.running).toBe(1);
  });
});

describe("sandbox input", () => {
  it("sends only the harness fields, never the owner", () => {
    const input = sandboxInput({ code: "function f() {}", functionName: "f", inputs: [[1]], timeoutMs: 1000, owner: "user-id-123" });
    expect(input).toEqual({ code: "function f() {}", functionName: "f", inputs: [[1]], timeoutMs: 1000 });
    expect(JSON.stringify(input)).not.toContain("user-id-123");
  });

  it("reports the disabled runner as unavailable without running anything", async () => {
    const runner = new DisabledCodeRunner();
    expect(runner.available).toBe(false);
    await expect(runner.run()).resolves.toMatchObject({ kind: "runner-error" });
  });
});
