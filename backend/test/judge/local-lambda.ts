import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_RUNNER_IMAGE } from "../../src/config/env.js";
import type { JudgeRequest } from "../../src/modules/assessments/runner/judge-function.js";
import { LambdaCodeRunner, type InvokeReply } from "../../src/modules/assessments/runner/lambda-runner.js";

const built = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.cache/judge");
const docker = (...args: string[]) => execFileSync("docker", args, { encoding: "utf8", windowsHide: true }).trim();

/** What Lambda does around the function: the event in, the answer out. */
const BOOTSTRAP = `
import { handler } from "/var/task/index.mjs";
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
process.stdout.write(JSON.stringify(await handler(JSON.parse(Buffer.concat(chunks).toString("utf8")))));`;

/** Stands for the keys of the function's role, which the submitted code must never see. */
export const CANARY = "canary-secret";

/**
 * The real packages of `judge:build` in a container laid out like AWS Lambda: the function in /var/task, the layer in /opt,
 * a user without rights, a /tmp one can write to, no network. It proves the function and the packages, not AWS.
 */
export class LocalLambda extends LambdaCodeRunner {
  private readonly container: string;

  constructor() {
    super({ region: "local-test-1", name: "local" });
    if (!existsSync(path.join(built, "libraries.zip"))) throw new Error("Run `npm run judge:build` first");
    this.container = docker("run", "-d", "--rm", "--init", "--pull", "never", "--network", "none", "--memory", "4g", "--name", `codearena-lambda-check-${process.pid}`, DEFAULT_RUNNER_IMAGE, "sleep", "1800");
    for (const [file, place] of [["function.zip", "/var/task"], ["libraries.zip", "/opt"]] as const) {
      docker("cp", path.join(built, file), `${this.container}:/${file}`);
      docker("exec", this.container, "unzip", "-q", `/${file}`, "-d", place);
    }
  }

  close(): void {
    docker("rm", "-f", this.container);
  }

  protected override invoke(request: JudgeRequest): Promise<InvokeReply> {
    return new Promise((resolve, reject) => {
      const child = spawn("docker", ["exec", "-i", "-u", "node", "-e", `AWS_SECRET_ACCESS_KEY=${CANARY}`, this.container, "node", "--input-type=module", "-e", BOOTSTRAP], { windowsHide: true });
      let payload = "";
      let errors = "";
      child.stdout.on("data", (chunk: Buffer) => (payload += chunk.toString("utf8")));
      child.stderr.on("data", (chunk: Buffer) => (errors += chunk.toString("utf8")));
      child.on("error", reject);
      child.on("close", (code) => (code === 0 ? resolve({ payload, failed: false }) : resolve({ payload: JSON.stringify({ errorType: "Runtime.ExitError", errorMessage: errors.slice(0, 200) }), failed: true })));
      child.stdin.on("error", () => undefined);
      child.stdin.end(JSON.stringify(request));
    });
  }
}
