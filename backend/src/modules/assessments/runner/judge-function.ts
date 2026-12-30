import { spawn } from "node:child_process";

/**
 * The AWS Lambda function that runs players' code in production: the counterpart of the Docker container. It is deployed
 * on its own (scripts/build-judge-function.ts), so it may import nothing but Node.js itself.
 *
 * Lambda gives every player a virtual machine of their own (tenant isolation), the network has no way out
 * (infra/judge/template.yaml), and the code runs in a child process that may only read the libraries.
 */
export interface JudgeRequest {
  /** What Node.js is started with, see harnessArgs. */
  args: string[];
  input: unknown;
  memoryMb: number;
  timeoutMs: number;
  maxOutputBytes: number;
}

export type JudgeResponse = { kind: "exited"; code: number; stdout: string } | { kind: "timeout" } | { kind: "output-limit" };

/** The libraries come as a layer, and Lambda unpacks layers here: the same place as in the container. */
const LIBRARIES = "/opt/judge";
/** Exit codes of a process ended by a signal, as a shell and Docker report them. */
const SIGNAL_CODES: Partial<Record<NodeJS.Signals, number>> = { SIGABRT: 134, SIGKILL: 137, SIGSEGV: 139 };

export function handler({ args, input, memoryMb, timeoutMs, maxOutputBytes }: JudgeRequest): Promise<JudgeResponse> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      // No writing, no other files, no processes or threads of its own, even for code that breaks out of the harness.
      ["--permission", `--allow-fs-read=${LIBRARIES}/*`, `--max-old-space-size=${memoryMb}`, ...args],
      // An empty environment: the function's own holds the keys of its role.
      { env: {}, cwd: "/tmp", stdio: ["pipe", "pipe", "ignore"] },
    );
    const chunks: Buffer[] = [];
    let size = 0;
    let stopped: JudgeResponse | undefined;
    const stop = (why: JudgeResponse) => {
      stopped ??= why;
      child.kill("SIGKILL");
    };
    const timer = setTimeout(() => stop({ kind: "timeout" }), timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxOutputBytes) stop({ kind: "output-limit" });
      else chunks.push(chunk);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    // Only now may the function answer: Lambda freezes whatever still runs and lets it go on in the player's next run.
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      resolve(stopped ?? { kind: "exited", code: code ?? SIGNAL_CODES[signal!] ?? 137, stdout: Buffer.concat(chunks).toString("utf8") });
    });
    child.stdin.on("error", () => undefined);
    child.stdin.end(JSON.stringify(input));
  });
}
