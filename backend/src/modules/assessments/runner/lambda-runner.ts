import { createHmac, randomBytes } from "node:crypto";
import { InvokeCommand, LambdaClient, TooManyRequestsException } from "@aws-sdk/client-lambda";
import { Injectable, Logger } from "@nestjs/common";
import { DEFAULT_LIMITS, harnessArgs, KILLED_EXIT_CODE, MAX_OUTPUT_BYTES, SandboxCodeRunner, WALL_CLOCK_MS, type ProgramJob, type ProgramOutcome } from "./code-runner.js";
import type { JudgeRequest } from "./judge-function.js";
import { RunSlots } from "./run-slots.js";

export interface JudgeFunction {
  region: string;
  /** Name or ARN of the function. */
  name: string;
}

/** What Lambda answered: the function's own answer, or how the function itself failed. */
export interface InvokeReply {
  payload: string;
  failed: boolean;
}

const MAX_CONCURRENT = 10;
const MAX_QUEUED = 20;
const MAX_PER_OWNER = 1;
/** Longer than the function's own limit (20 s) and a cold start, so that Lambda's answer comes first. */
const REQUEST_TIMEOUT_MS = 35_000;

/** Ways the submitted code can bring the whole function down. Any other failure is a fault of the deployment. */
const KILLED_BY_CODE: ReadonlySet<unknown> = new Set(["Runtime.ExitError", "Runtime.OutOfMemory"]);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads the function's answer. It is untrusted: the submitted code ran next to what wrote it. Null: not an answer. */
export function readReply({ payload, failed }: InvokeReply): ProgramOutcome | null {
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return null;
  }
  if (!isRecord(raw)) return null;
  if (failed) {
    if (raw.errorType === "Sandbox.Timedout") return { kind: "timeout" };
    return KILLED_BY_CODE.has(raw.errorType) ? { kind: "exited", code: KILLED_EXIT_CODE, stdout: "" } : null;
  }
  if (raw.kind === "timeout" || raw.kind === "output-limit") return { kind: raw.kind };
  if (raw.kind !== "exited" || !Number.isInteger(raw.code) || typeof raw.stdout !== "string") return null;
  return raw.stdout.length > MAX_OUTPUT_BYTES ? { kind: "output-limit" } : { kind: "exited", code: raw.code as number, stdout: raw.stdout };
}

/**
 * Runs submissions in the AWS Lambda function of judge-function.ts. Every player is a tenant of their own, so no two
 * players ever share a virtual machine; AWS sees a random name instead of the user's id. Nothing is run when the
 * function cannot be reached: the outcome is "unavailable", or "busy" when AWS refuses for lack of room.
 */
@Injectable()
export class LambdaCodeRunner extends SandboxCodeRunner {
  private readonly logger = new Logger("LambdaCodeRunner");
  private readonly slots = new RunSlots(MAX_CONCURRENT, MAX_QUEUED, MAX_PER_OWNER);
  private readonly tenantKey = randomBytes(32);
  private readonly client: LambdaClient;

  constructor(private readonly judge: JudgeFunction) {
    super();
    // Keys come from the SDK's own chain: the environment, or the role of the server.
    this.client = new LambdaClient({ region: judge.region, maxAttempts: 2, requestHandler: { requestTimeout: REQUEST_TIMEOUT_MS, throwOnRequestTimeout: true, connectionTimeout: 5_000 } });
  }

  async runProgram(job: ProgramJob): Promise<ProgramOutcome> {
    const admission = this.slots.acquire(job.owner);
    if (typeof admission === "string") return { kind: "busy", reason: admission };
    const release = await admission;
    try {
      const reply = await this.invoke(
        { args: harnessArgs(job.harness), input: job.input, memoryMb: (job.limits ?? DEFAULT_LIMITS).memoryMb, timeoutMs: WALL_CLOCK_MS, maxOutputBytes: MAX_OUTPUT_BYTES },
        createHmac("sha256", this.tenantKey).update(job.owner).digest("hex"),
      );
      const outcome = readReply(reply);
      if (outcome) return outcome;
      this.logger.error(`The judge function gave no usable answer: ${reply.payload.slice(0, 300)}`);
    } catch (error) {
      if (error instanceof TooManyRequestsException) return { kind: "busy", reason: "queue-full" };
      this.logger.error(`Could not reach the judge function: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
    } finally {
      release();
    }
    return { kind: "unavailable" };
  }

  /** One synchronous call. Separate so tests can put something else in Lambda's place. */
  protected async invoke(request: JudgeRequest, tenantId: string): Promise<InvokeReply> {
    const { Payload, FunctionError } = await this.client.send(new InvokeCommand({ FunctionName: this.judge.name, TenantId: tenantId, Payload: Buffer.from(JSON.stringify(request)) }));
    return { payload: Buffer.from(Payload ?? []).toString("utf8"), failed: FunctionError !== undefined };
  }
}
