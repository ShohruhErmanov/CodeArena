import { beforeEach, describe, expect, it, vi } from "vitest";

const made: FakeContext[] = [];
class FakeContext {
  state: "suspended" | "running" = "suspended";
  constructor() {
    made.push(this);
  }
  async resume() {
    this.state = "running";
  }
  async suspend() {
    this.state = "suspended";
  }
}

describe("the page's sound output", () => {
  beforeEach(() => {
    made.length = 0;
    vi.resetModules();
    vi.stubGlobal("AudioContext", FakeContext);
  });

  it("is made once, however many ask for it", async () => {
    const { audioContext } = await import("./audioOutput");
    expect(audioContext()).toBe(audioContext());
    expect(made).toHaveLength(1);
  });

  it("sleeps only when nobody is heard any more", async () => {
    const { audioContext, restAudio, wakeAudio } = await import("./audioOutput");
    audioContext();
    const [car, traffic] = [{}, {}];
    wakeAudio(car);
    wakeAudio(traffic);
    expect(made[0]!.state).toBe("running");
    restAudio(car);
    restAudio(car);
    expect(made[0]!.state).toBe("running");
    restAudio(traffic);
    expect(made[0]!.state).toBe("suspended");
  });

  it("is silent without a sound device and does not try again and again", async () => {
    const attempts = vi.fn(() => {
      throw new Error("no device");
    });
    vi.stubGlobal("AudioContext", attempts);
    const { audioContext, wakeAudio } = await import("./audioOutput");
    expect(audioContext()).toBeNull();
    expect(audioContext()).toBeNull();
    wakeAudio({});
    expect(attempts).toHaveBeenCalledTimes(1);
  });
});
