import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { CAREER_QUIZ, PROVEN_STEPS } from "../../config/tutorial.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { employmentSteps } from "../employment/employment.service.js";
import { NotificationsService } from "../notifications/notifications.service.js";
import { provenSteps } from "../recruitment/applications.service.js";
import { ResumeService } from "../recruitment/resume.service.js";
import { currentMission, missionByCode, missionViews, type MissionView } from "./domain/progress.js";
import type { CompleteStepDto } from "./dto/tutorial.dto.js";
import { learningSteps } from "./evidence.js";

type Tx = Prisma.TransactionClient;

/**
 * Tutorial progress. The server cannot see the 3D city, so steps like "go home" are the client's word and earn nothing; a
 * reward needs something the server checks itself and is paid once per player. Steps of the job search are read from its records.
 */
@Injectable()
export class TutorialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
    private readonly wallets: WalletService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly resumes: ResumeService,
  ) {}

  overview(userId: string) {
    return this.view(this.prisma, userId);
  }

  async completeStep(userId: string, code: string, { step, answers }: CompleteStepDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const mission = await this.find(tx, userId, code);
      const index = mission.steps.indexOf(step);
      if (index < 0) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Mission not found");
      // A repeated request, or a second tab: this step has been counted.
      if (mission.state === "COMPLETED" || mission.state === "SKIPPED" || index < mission.step) return this.view(tx, userId);
      this.requireOpen(mission);
      if (index > mission.step) throw new ApiError(HttpStatus.CONFLICT, "TUTORIAL_STEP_ORDER", "Finish the earlier steps first");
      if (step === "quiz") {
        const wrong = this.wrongAnswers(answers);
        if (wrong.length > 0) return { ...(await this.view(tx, userId)), wrong };
      }
      if (PROVEN_STEPS.includes(step) && !(await this.proven(tx, userId, step))) {
        throw new ApiError(HttpStatus.CONFLICT, "TUTORIAL_NOT_PROVEN", "This is not done yet: the server has no record of it");
      }
      const done = index + 1 === mission.steps.length;
      const completedAt = mission.completedAt ?? (done ? new Date() : null);
      const data = { step: index + 1, status: done ? ("COMPLETED" as const) : ("IN_PROGRESS" as const), completedAt };
      await tx.tutorialProgress.upsert({ where: { userId_mission: { userId, mission: code } }, create: { userId, mission: code, ...data }, update: data });
      const paid = done && !mission.completedAt ? await this.reward(tx, userId, mission, ip) : 0;
      return { ...(await this.view(tx, userId)), paid };
    });
  }

  async skip(userId: string, code: string) {
    return this.prisma.$transaction(async (tx) => {
      const mission = await this.find(tx, userId, code);
      if (mission.state !== "COMPLETED" && mission.state !== "SKIPPED") {
        this.requireOpen(mission);
        await this.end(tx, userId, mission);
      }
      return this.view(tx, userId);
    });
  }

  /** Ends the tutorial for now. Missions of later phases still open when they are delivered. */
  async skipAll(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      const open = (await this.missions(tx, userId)).filter((m) => m.state === "AVAILABLE" || m.state === "IN_PROGRESS" || m.state === "LOCKED");
      for (const mission of open) await this.end(tx, userId, mission);
      return this.view(tx, userId);
    });
  }

  /** From the first step again; what was completed before stays completed and is not paid twice. */
  async replay(userId: string, code: string) {
    return this.prisma.$transaction(async (tx) => {
      const mission = await this.find(tx, userId, code);
      if (mission.state !== "COMPLETED" && mission.state !== "SKIPPED") throw new ApiError(HttpStatus.CONFLICT, "TUTORIAL_NOT_FINISHED", "Only a finished mission can be replayed");
      await tx.tutorialProgress.update({ where: { userId_mission: { userId, mission: code } }, data: { status: "IN_PROGRESS", step: 0 } });
      return this.view(tx, userId);
    });
  }

  /** Skipping a replay of a completed mission leaves it completed. PostgreSQL checks the row to insert first, so it needs its date too. */
  private async end(tx: Tx, userId: string, { code, completedAt }: MissionView) {
    const status = completedAt ? "COMPLETED" : "SKIPPED";
    await tx.tutorialProgress.upsert({ where: { userId_mission: { userId, mission: code } }, create: { userId, mission: code, status, completedAt }, update: { status } });
  }

  private async find(tx: Tx, userId: string, code: string): Promise<MissionView> {
    if (!missionByCode(code)) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Mission not found");
    // Requests of one player wait for each other, so a step is counted and paid once.
    await this.identities.lock(tx, userId);
    return (await this.missions(tx, userId)).find((m) => m.code === code)!;
  }

  private requireOpen({ state }: MissionView): void {
    if (state === "CLOSED" || state === "LOCKED") throw new ApiError(HttpStatus.CONFLICT, "TUTORIAL_MISSION_CLOSED", "This mission is not open yet");
  }

  private wrongAnswers(answers: readonly string[] | undefined): string[] {
    if (answers?.length !== CAREER_QUIZ.length) throw new ApiError(HttpStatus.BAD_REQUEST, "QUIZ_INCOMPLETE", "Answer every question");
    return CAREER_QUIZ.filter((q, i) => q.answer !== answers[i]).map((q) => q.code);
  }

  private async reward(tx: Tx, userId: string, { code, reward }: MissionView, ip: string | null): Promise<number> {
    const paid = reward === 0 ? 0 : await this.wallets.earn(tx, "OTHER_REWARD", { userId, amount: reward, source: "TUTORIAL", code, description: `Tutorial: ${code}`, key: `tutorial:${userId}:${code}` });
    if (paid > 0) await this.notifications.send(tx, { userId, type: "TUTORIAL_REWARD", params: { mission: code, amount: paid }, dedupeKey: `tutorial:${code}` });
    await this.audit.record({ actorUserId: userId, action: "TUTORIAL_MISSION_COMPLETED", entityType: "TutorialProgress", entityId: code, metadata: { paid }, ipAddress: ip }, tx);
    return paid;
  }

  private async proven(db: Tx, userId: string, step: string): Promise<boolean> {
    return (await learningSteps(db, userId)).has(step) || (await provenSteps(db, this.resumes, userId)).has(step) || (await employmentSteps(db, userId)).has(step);
  }

  private async missions(db: Tx, userId: string) {
    return missionViews(await db.tutorialProgress.findMany({ where: { userId } }));
  }

  private async view(db: Tx, userId: string) {
    const missions = await this.missions(db, userId);
    const current = currentMission(missions);
    const step = current?.steps[current.step];
    // The client may claim a step the records prove; nothing is paid by looking.
    const ready = step !== undefined && PROVEN_STEPS.includes(step) && (await this.proven(db, userId, step));
    return { missions, current: current?.code ?? null, ready, quiz: CAREER_QUIZ.map(({ code, options }) => ({ code, options })) };
  }
}
