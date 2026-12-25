import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma, SkillEventType, SkillLevel } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { EDUCATION_REWARDS } from "../../config/economy.js";
import { AuditService } from "../audit/audit.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { LEVEL_NAMES, levelRank } from "./domain/levels.js";

type Tx = Prisma.TransactionClient;

export interface SkillEventInput {
  userId: string;
  skillId: number | null;
  level: SkillLevel | null;
  eventType: SkillEventType;
  attemptId?: string | null;
  requestId?: string | null;
  actorUserId?: string | null;
  note?: string | null;
}

/**
 * The only code path that changes a developer's verified skill level. Callers
 * (auto-verification after a passed Beginner assessment, mentor approval) pass
 * their transaction, so the level, the history event and the audit entry commit
 * together or not at all.
 */
@Injectable()
export class SkillProgressService {
  constructor(
    private readonly audit: AuditService,
    private readonly wallets: WalletService,
  ) {}

  recordEvent(tx: Tx, event: SkillEventInput): Promise<unknown> {
    return tx.skillProgressEvent.create({
      data: {
        userId: event.userId,
        skillId: event.skillId,
        level: event.level,
        eventType: event.eventType,
        attemptId: event.attemptId ?? null,
        requestId: event.requestId ?? null,
        actorUserId: event.actorUserId ?? null,
        note: event.note ?? null,
      },
    });
  }

  /**
   * Grants `level`; returns "already" when the developer already holds it or a
   * higher level. Levels are climbed one at a time, and the update is conditional
   * on the level just read, so two concurrent grants cannot both apply.
   */
  async grantLevel(
    tx: Tx,
    input: { userId: string; skillId: number; level: SkillLevel; actorUserId: string | null; attemptId?: string | null; requestId?: string | null; note: string; ip: string | null },
  ): Promise<"granted" | "already"> {
    const target = levelRank(input.level);
    const current = await tx.developerSkill.findUnique({ where: { userId_skillId: { userId: input.userId, skillId: input.skillId } } });
    const have = current ? levelRank(current.level) : 0;
    if (have >= target) return "already";
    if (have !== target - 1) {
      throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "The previous level of this skill must be verified first");
    }

    if (current) {
      const changed = await tx.developerSkill.updateMany({
        where: { id: current.id, level: current.level },
        data: { level: input.level, verifiedAt: new Date() },
      });
      if (changed.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "This skill changed at the same time. Try again.");
    } else {
      // The (user_id, skill_id) unique constraint turns a concurrent duplicate into a P2002 conflict.
      await tx.developerSkill.create({ data: { userId: input.userId, skillId: input.skillId, level: input.level, verifiedAt: new Date() } });
    }

    await this.recordEvent(tx, {
      userId: input.userId,
      skillId: input.skillId,
      level: input.level,
      eventType: "LEVEL_VERIFIED",
      attemptId: input.attemptId ?? null,
      requestId: input.requestId ?? null,
      actorUserId: input.actorUserId,
      note: input.note,
    });
    await this.audit.record(
      {
        actorUserId: input.actorUserId,
        action: "SKILL_LEVEL_VERIFIED",
        entityType: "DeveloperSkill",
        entityId: `${input.userId}:${input.skillId}`,
        metadata: { level: input.level, levelName: LEVEL_NAMES[input.level], via: input.requestId ? "mentor-review" : "assessment", attemptId: input.attemptId ?? null, requestId: input.requestId ?? null },
        ipAddress: input.ip,
      },
      tx,
    );
    const skill = await tx.skill.findUniqueOrThrow({ where: { id: input.skillId }, select: { code: true, name: true } });
    await this.wallets.earn(tx, "EDUCATION_REWARD", {
      userId: input.userId,
      amount: EDUCATION_REWARDS.skillLevel[input.level],
      source: "SKILL_LEVEL",
      code: skill.code,
      description: `${skill.name}: ${LEVEL_NAMES[input.level]}`,
      key: `skill:${input.skillId}:${input.level}:${input.userId}`,
    });
    return "granted";
  }
}
