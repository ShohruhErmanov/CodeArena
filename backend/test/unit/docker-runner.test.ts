import { EventEmitter } from "node:events";
import { spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppConfig } from "../../src/config/env.js";
import { EXPRESS_HARNESS_SOURCE } from "../../src/modules/practice/express/express-harness.js";
import { JS_HARNESS_SOURCE } from "../../src/modules/practice/javascript/js-harness.js";
import { NODE_HARNESS_SOURCE } from "../../src/modules/practice/node/node-harness.js";
import { REACT_HARNESS_SOURCE } from "../../src/modules/practice/react/react-harness.js";
import {
  CONTAINER_LIMIT_SECONDS,
  CONTAINER_PREFIX,
  DockerCodeRunner,
  dockerRunArgs,
  EXIT_GRACE_MS,
  harnessArgs,
  ORPHAN_AGE_MS,
  staleContainerIds,
  type RunJob,
} from "../../src/modules/assessments/runner/code-runner.js";

/** A stand-in for the docker client process: tests decide when it prints and exits. */
class FakeChild extends EventEmitter {
  readonly stdout = new EventEmitter();
  readonly stderr = new EventEmitter();
  readonly stdin = Object.assign(new EventEmitter(), { end: vi.fn() });
  readonly kill = vi.fn();
}

/** The real DockerCodeRunner with docker itself replaced by fakes. */
class TestRunner extends DockerCodeRunner {
  readonly children: FakeChild[] = [];
  readonly spawnedArgs: string[][] = [];
  readonly killed: string[] = [];
  ps = "";
  inspect = "";

  constructor() {
    super({ codeRunnerImage: "judge-image" } as AppConfig);
  }

  protected override spawnProcess(args: string[]): ChildProcessWithoutNullStreams {
    const child = new FakeChild();
    this.children.push(child);
    this.spawnedArgs.push(args);
    return child as unknown as ChildProcessWithoutNullStreams;
  }

  protected override dockerKill(nameOrId: string): void {
    this.killed.push(nameOrId);
  }

  protected override dockerOutput(args: string[]): Promise<string> {
    return Promise.resolve(args[0] === "ps" ? this.ps : this.inspect);
  }

  containerName(index = 0): string {
    const args = this.spawnedArgs[index]!;
    return args[args.indexOf("--name") + 1]!;
  }
}

const job = (owner = "user-1"): RunJob => ({ code: "function f() { return 1; }", functionName: "f", inputs: [[]], timeoutMs: 1000, owner });
const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("docker run command", () => {
  it("keeps every isolation flag and adds an init process and an in-container time limit", () => {
    const args = dockerRunArgs("codearena-judge-abc", "judge-image");
    const image = args.indexOf("judge-image");
    expect(args.slice(0, image)).toEqual([
      "run", "--rm", "-i", "--init", "--pull", "never", "--name", "codearena-judge-abc",
      "--network", "none", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
      "--pids-limit", "64", "--memory", "128m", "--memory-swap", "128m", "--cpus", "0.5",
      "--ulimit", "nofile=64:64", "--user", "node",
    ]);
    expect(args.slice(image + 1, image + 6)).toEqual(["timeout", "-s", "KILL", String(CONTAINER_LIMIT_SECONDS), "node"]);
    expect(CONTAINER_LIMIT_SECONDS).toBeGreaterThan(15);
  });
});

describe("harness on the command line", () => {
  it("runs exactly the given module", () => {
    const harness = 'import path from "node:path";\nconst text = "ʻ ${x} \\\\n";\nconsole.log(path.posix.join("a", "b"), text, await Promise.resolve(1));';
    const { stdout, status } = spawnSync(process.execPath, harnessArgs(harness), { encoding: "utf8" });
    expect([status, stdout.trim()]).toEqual([0, 'a/b ʻ ${x} \\n 1']);
  });

  it.each([["Node.js", NODE_HARNESS_SOURCE], ["Express.js", EXPRESS_HARNESS_SOURCE], ["React", REACT_HARNESS_SOURCE], ["JavaScript", JS_HARNESS_SOURCE]])(
    "leaves room for the rest of a Windows command line around the %s harness",
    (_, harness) => {
      const mounts = Array.from({ length: 80 }, (_, i) => ({ source: `D:\\projects\\codearena\\backend\\node_modules\\package-${i}`, target: `/opt/judge/node_modules/package-${i}` }));
      expect(dockerRunArgs("codearena-judge-abc", "judge-image", { harness, mounts }).join(" ").length).toBeLessThan(32_000);
    },
  );
});

describe("DockerCodeRunner slot lifecycle", () => {
  it("returns the parsed result and frees the slot when the container exits", async () => {
    const runner = new TestRunner();
    const result = runner.run(job());
    await flush();
    const child = runner.children[0]!;
    expect(child.stdin.end).toHaveBeenCalledWith(expect.not.stringContaining("user-1"));
    child.stdout.emit("data", Buffer.from(JSON.stringify({ results: [{ ok: true, actual: "1" }] }) + "\n"));
    child.emit("close", 0);
    await expect(result).resolves.toEqual({ kind: "ok", results: [{ ok: true, actual: "1" }] });
    await flush();
    expect(runner.stats).toEqual({ running: 0, queued: 0 });
  });

  it("on timeout kills the container but holds the slot until the container has exited", async () => {
    const runner = new TestRunner();
    const result = runner.run(job());
    await flush();
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(result).resolves.toEqual({ kind: "timeout" });
    expect(runner.killed).toEqual([runner.containerName()]);
    expect(runner.stats.running).toBe(1);

    runner.children[0]!.emit("close", 137);
    await flush();
    expect(runner.stats.running).toBe(0);
  });

  it("frees the slot after a grace period if a killed container never reports its exit", async () => {
    const runner = new TestRunner();
    void runner.run(job());
    await flush();
    await vi.advanceTimersByTimeAsync(15_000);
    await vi.advanceTimersByTimeAsync(EXIT_GRACE_MS - 1);
    expect(runner.stats.running).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(runner.children[0]!.kill).toHaveBeenCalled();
    expect(runner.stats.running).toBe(0);
  });

  it("stops a run that floods its output and holds the slot until exit", async () => {
    const runner = new TestRunner();
    const result = runner.run(job());
    await flush();
    runner.children[0]!.stdout.emit("data", Buffer.alloc(70 * 1024, "x"));
    await expect(result).resolves.toEqual({ kind: "runner-error", message: "Output limit exceeded" });
    expect(runner.killed).toHaveLength(1);
    expect(runner.stats.running).toBe(1);
    runner.children[0]!.emit("close", 137);
    await flush();
    expect(runner.stats.running).toBe(0);
  });

  it("lets the next queued run start only after a timed-out container is gone", async () => {
    const runner = new TestRunner();
    void runner.run(job("a"));
    void runner.run(job("b"));
    const third = runner.run(job("c"));
    await flush();
    expect(runner.stats).toEqual({ running: 2, queued: 1 });
    await vi.advanceTimersByTimeAsync(15_000);
    // Both first runs timed out, but their containers have not exited yet.
    expect(runner.children).toHaveLength(2);
    runner.children[0]!.emit("close", 137);
    await flush();
    expect(runner.children).toHaveLength(3);
    runner.children[2]!.emit("close", 0);
    await expect(third).resolves.toMatchObject({ kind: "runner-error" });
  });

  it("reports an unavailable runner when docker cannot start, and frees the slot", async () => {
    const runner = new TestRunner();
    const result = runner.run(job());
    await flush();
    runner.children[0]!.emit("error", new Error("spawn docker ENOENT"));
    await expect(result).resolves.toEqual({ kind: "runner-error", message: "The code runner is unavailable" });
    await flush();
    expect(runner.stats.running).toBe(0);
  });

  it("does not crash when the container closes its input early", async () => {
    const runner = new TestRunner();
    void runner.run(job());
    await flush();
    expect(() => runner.children[0]!.stdin.emit("error", new Error("write EPIPE"))).not.toThrow();
  });
});

describe("orphan sweep", () => {
  const now = Date.parse("2026-12-13T12:00:00Z");
  const at = (msAgo: number) => new Date(now - msAgo).toISOString().replace("Z", "123456Z");

  it("selects only containers older than the orphan age", () => {
    const output = [`old ${at(ORPHAN_AGE_MS + 1)}`, `young ${at(ORPHAN_AGE_MS - 1_000)}`, "", "broken"].join("\n");
    expect(staleContainerIds(output, now)).toEqual(["old"]);
  });

  it("kills stale judge containers and leaves runs in flight alone", async () => {
    const runner = new TestRunner();
    runner.ps = "old\nyoung\n";
    runner.inspect = `old ${at(5 * 60_000)}\nyoung ${at(2_000)}\n`;
    await expect(runner.sweepOrphans(now)).resolves.toBe(1);
    expect(runner.killed).toEqual(["old"]);
  });

  it("does nothing when no judge containers exist", async () => {
    const runner = new TestRunner();
    await expect(runner.sweepOrphans(now)).resolves.toBe(0);
    expect(runner.killed).toEqual([]);
    expect(CONTAINER_PREFIX).toBe("codearena-judge-");
  });
});
