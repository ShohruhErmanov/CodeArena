import { randomInt } from "node:crypto";
import { HttpStatus, Injectable } from "@nestjs/common";
import type { JobShift, Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { JOBS, SIDE_JOBS_PER_DAY, type Job } from "../../config/economy.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { leastTime, metres, payAfter, planShift, type Plan } from "./domain/work.js";
import type { AnswerTaskDto, ReachStopDto } from "./dto/jobs.dto.js";

type Tx = Prisma.TransactionClient;

const planOf = (shift: Pick<JobShift, "plan">) => shift.plan as unknown as Plan;
const jobOf = (code: string) => JOBS.find((j) => j.code === code);
const stepsOf = (plan: Plan) => (plan.kind === "ROUTE" ? plan.stops.length : plan.tasks.length);

function startOfDay(): Date {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

/** What the player may know of a shift: where to go next or the task at hand, never an answer. */
function toView(shift: JobShift, job: Job) {
  const plan = planOf(shift);
  const active = shift.status === "ACTIVE";
  return {
    id: shift.id,
    jobCode: shift.jobCode,
    status: shift.status,
    step: shift.step,
    steps: stepsOf(plan),
    mistakes: shift.mistakes,
    maxMistakes: job.kind === "DESK" ? job.maxMistakes : null,
    reward: job.kind === "DESK" ? payAfter(job, shift.reward, shift.mistakes) : shift.reward,
    paid: shift.paid,
    startedAt: shift.startedAt,
    expiresAt: shift.expiresAt,
    stops: plan.kind === "ROUTE" ? plan.stops : null,
    radius: job.kind === "ROUTE" ? job.radius : null,
    by: job.kind === "ROUTE" ? job.by : null,
    task: active && plan.kind === "DESK" ? (plan.tasks[shift.step]?.task ?? null) : null,
    /** The next step is not accepted before. */
    readyAt: active ? new Date(shift.stepAt.getTime() + leastTime(job, plan, shift.step)) : null,
    serverTime: new Date(),
  };
}

/**
 * Work for CA Coins. The server fixes the plan and the pay when a shift starts, checks every step (order, place, time,
 * answers) and pays once, in the transaction that completes the shift. It cannot see the 3D world: a position is the
 * client's word, so a stop is believed only after the time the way takes at top speed.
 */
@Injectable()
export class JobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletService,
    private readonly audit: AuditService,
  ) {}

  async overview(userId: string) {
    const since = startOfDay();
    const earned = await this.earnedToday(this.prisma, userId);
    const shifts = await this.prisma.jobShift.findMany({
      where: { userId, OR: [{ startedAt: { gte: since } }, { finishedAt: { gte: since } }, { status: "ACTIVE" }] },
      orderBy: { startedAt: "asc" },
    });
    const active = shifts.find((s) => s.status === "ACTIVE" && s.expiresAt > new Date());
    const activeJob = active && jobOf(active.jobCode);
    return {
      jobs: JOBS.map((job) => {
        const own = shifts.filter((s) => s.jobCode === job.code);
        const last = Math.max(0, ...own.map((s) => s.finishedAt?.getTime() ?? 0));
        const { code, venue, difficulty, kind, dailyLimit, cooldownSeconds } = job;
        return {
          code, venue, difficulty, kind,
          by: job.kind === "ROUTE" ? job.by : null,
          steps: job.kind === "ROUTE" ? job.legs.length : job.tasks,
          pay: job.kind === "ROUTE" ? this.payRange(job) : { from: payAfter(job, job.pay, job.maxMistakes), to: job.pay },
          left: Math.max(0, dailyLimit - own.filter((s) => s.status === "COMPLETED" && s.finishedAt && s.finishedAt >= since).length),
          availableAt: last > 0 ? new Date(last + cooldownSeconds * 1000) : null,
        };
      }),
      shift: active && activeJob ? toView(active, activeJob) : null,
      /** All side jobs share one daily limit; the last shift is paid up to it. */
      today: { earned, limit: SIDE_JOBS_PER_DAY },
      serverTime: new Date(),
    };
  }

  private async earnedToday(db: Tx, userId: string): Promise<number> {
    const { _sum } = await db.jobShift.aggregate({ where: { userId, status: "COMPLETED", finishedAt: { gte: startOfDay() } }, _sum: { paid: true } });
    return _sum.paid ?? 0;
  }

  private payRange(job: Extract<Job, { kind: "ROUTE" }>) {
    const way = (end: 0 | 1) => job.legs.reduce((sum, leg) => sum + leg[end], 0);
    const pay = (length: number) => Math.round((job.basePay + job.payPerMetre * length) / 10) * 10;
    return { from: pay(way(0)), to: pay(way(1)) };
  }

  async start(userId: string, jobCode: string) {
    const job = jobOf(jobCode);
    if (!job) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Job not found");
    return this.prisma.$transaction(async (tx) => {
      // One player's requests wait for each other here, so that two clicks cannot start two shifts.
      await this.wallets.lock(tx, userId);
      const now = new Date();
      await tx.jobShift.updateMany({ where: { userId, status: "ACTIVE", expiresAt: { lte: now } }, data: { status: "FAILED", finishedAt: now } });
      if (await tx.jobShift.findFirst({ where: { userId, status: "ACTIVE" }, select: { id: true } })) throw new ApiError(HttpStatus.CONFLICT, "JOB_IN_PROGRESS", "Finish or leave your current shift first");
      const paidToday = await tx.jobShift.count({ where: { userId, jobCode, status: "COMPLETED", finishedAt: { gte: startOfDay() } } });
      if (paidToday >= job.dailyLimit) throw new ApiError(HttpStatus.CONFLICT, "JOB_DAILY_LIMIT", "There is no more of this work today. Come back tomorrow.");
      if ((await this.earnedToday(tx, userId)) >= SIDE_JOBS_PER_DAY) throw new ApiError(HttpStatus.CONFLICT, "JOB_INCOME_LIMIT", "You have earned all that side jobs pay on one day. Come back tomorrow.");
      const last = await tx.jobShift.findFirst({ where: { userId, jobCode, finishedAt: { not: null } }, orderBy: { finishedAt: "desc" }, select: { finishedAt: true } });
      const availableAt = (last?.finishedAt?.getTime() ?? 0) + job.cooldownSeconds * 1000;
      if (last && availableAt > now.getTime()) throw new ApiError(HttpStatus.CONFLICT, "JOB_COOLDOWN", "Take a short break before the next shift", { availableAt: new Date(availableAt) });

      const { plan, reward, seconds } = planShift(job, (below) => randomInt(below));
      const shift = await tx.jobShift.create({
        data: { userId, jobCode, plan: plan as unknown as Prisma.InputJsonValue, reward, startedAt: now, stepAt: now, expiresAt: new Date(now.getTime() + seconds * 1000) },
      });
      return toView(shift, job);
    });
  }

  reachStop(userId: string, id: string, { step, x, z }: ReachStopDto, ip: string | null) {
    return this.work(userId, id, step, ip, (shift, job, plan) => {
      if (job.kind !== "ROUTE" || plan.kind !== "ROUTE") throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This shift has no stops");
      if (metres(plan.stops[shift.step]!, { x, z }) > job.radius + 1) throw new ApiError(HttpStatus.CONFLICT, "JOB_NOT_THERE", "You are not at the stop yet");
      return { mistakes: shift.mistakes, done: true, failed: false };
    });
  }

  answer(userId: string, id: string, { step, answer }: AnswerTaskDto, ip: string | null) {
    return this.work(userId, id, step, ip, (shift, job, plan) => {
      if (job.kind !== "DESK" || plan.kind !== "DESK") throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This shift has no tasks");
      const done = plan.tasks[shift.step]!.answer === answer;
      const mistakes = shift.mistakes + (done ? 0 : 1);
      return { mistakes, done, failed: mistakes > job.maxMistakes };
    });
  }

  async quit(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const { shift, job } = await this.hold(tx, userId, id);
      if (shift.status !== "ACTIVE") return toView(shift, job);
      return toView(await tx.jobShift.update({ where: { id }, data: { status: "QUIT", finishedAt: new Date() } }), job);
    });
  }

  /** The own shift, held until the transaction ends. Others' shifts do not exist for this player. */
  private async hold(tx: Tx, userId: string, id: string) {
    // The wallet first, always: starting, working and paying then never wait for each other in a circle.
    await this.wallets.lock(tx, userId);
    const shift = await tx.jobShift.findFirst({ where: { id, userId } });
    const job = shift && jobOf(shift.jobCode);
    if (!shift || !job) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Shift not found");
    return { shift, job };
  }

  private async work(userId: string, id: string, step: number, ip: string | null, judge: (shift: JobShift, job: Job, plan: Plan) => { mistakes: number; done: boolean; failed: boolean }) {
    return this.prisma.$transaction(async (tx) => {
      const { shift, job } = await this.hold(tx, userId, id);
      // A repeated request, or one for a shift that is over: the present state is the answer, and nothing is paid again.
      if (shift.status !== "ACTIVE" || step < shift.step) return toView(shift, job);
      if (step > shift.step) throw new ApiError(HttpStatus.CONFLICT, "JOB_WRONG_STEP", "The steps before this one are not done yet");
      const now = new Date();
      if (shift.expiresAt <= now) return toView(await tx.jobShift.update({ where: { id }, data: { status: "FAILED", finishedAt: now } }), job);
      const plan = planOf(shift);
      const readyAt = shift.stepAt.getTime() + leastTime(job, plan, shift.step);
      if (now.getTime() < readyAt) throw new ApiError(HttpStatus.CONFLICT, "JOB_TOO_FAST", "That was faster than possible. Wait a moment.", { readyAt: new Date(readyAt) });

      const { mistakes, done, failed } = judge(shift, job, plan);
      if (failed) return toView(await tx.jobShift.update({ where: { id }, data: { mistakes, status: "FAILED", finishedAt: now } }), job);
      const next = shift.step + (done ? 1 : 0);
      if (next < stepsOf(plan)) return toView(await tx.jobShift.update({ where: { id }, data: { mistakes, step: next, stepAt: now } }), job);

      // Never nothing: a shift only starts below the limit, and no other one is paid while it runs.
      const amount = Math.min(job.kind === "DESK" ? payAfter(job, shift.reward, mistakes) : shift.reward, SIDE_JOBS_PER_DAY - (await this.earnedToday(tx, userId)));
      const paid = await this.wallets.earn(tx, job.kind === "DESK" ? "SALARY" : "JOB_REWARD", { userId, amount, source: "JOB", code: job.code, description: job.name, key: `job:${id}` });
      const finished = await tx.jobShift.update({ where: { id }, data: { mistakes, step: next, stepAt: now, status: "COMPLETED", paid, finishedAt: now } });
      await this.audit.record({ actorUserId: userId, action: "JOB_SHIFT_COMPLETED", entityType: "JobShift", entityId: id, metadata: { jobCode: job.code, paid, mistakes }, ipAddress: ip }, tx);
      return toView(finished, job);
    });
  }
}
