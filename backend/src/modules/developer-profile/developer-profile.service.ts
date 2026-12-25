import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { readAvatar } from "./domain/avatar.js";
import type { UpdateProfileDto } from "./dto/profile.dto.js";

const PROFILE_SELECT = {
  id: true,
  displayName: true,
  headline: true,
  avatar: true,
  xp: true,
  xpSpent: true,
  rep: true,
  createdAt: true,
  rank: { select: { code: true, level: true, title: true } },
  user: { select: { role: true } },
} satisfies Prisma.DeveloperProfileSelect;

type ProfileRow = Prisma.DeveloperProfileGetPayload<{ select: typeof PROFILE_SELECT }>;

function toView(row: ProfileRow) {
  return {
    id: row.id,
    displayName: row.displayName,
    headline: row.headline,
    avatar: readAvatar(row.avatar),
    rank: row.rank,
    /** Everything ever earned (ranks count this) and what is left of it to pay with. */
    xp: row.xp,
    xpBalance: row.xp - row.xpSpent,
    rep: row.rep,
    role: row.user.role,
    memberSince: row.createdAt,
  };
}

export type ProfileView = ReturnType<typeof toView>;

@Injectable()
export class DeveloperProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Always the caller's own profile: the id comes from the session, never from the request (no IDOR). */
  async getOwn(userId: string): Promise<ProfileView> {
    const row = await this.prisma.developerProfile.findUnique({ where: { userId }, select: PROFILE_SELECT });
    if (!row) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Developer profile not found");
    return toView(row);
  }

  async updateOwn(userId: string, dto: UpdateProfileDto, ip: string | null): Promise<ProfileView> {
    const data: Prisma.DeveloperProfileUpdateInput = {};
    if (dto.displayName !== undefined) {
      data.displayName = dto.displayName;
      data.displayNameKey = dto.displayName.toLowerCase();
    }
    if (dto.headline !== undefined) data.headline = dto.headline.length > 0 ? dto.headline : null;
    if (dto.avatar !== undefined) data.avatar = { outfit: dto.avatar.outfit, skinTone: dto.avatar.skinTone };
    if (Object.keys(data).length === 0) return this.getOwn(userId);

    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.developerProfile.update({ where: { userId }, data, select: PROFILE_SELECT });
        await this.audit.record(
          { actorUserId: userId, action: "PROFILE_UPDATED", entityType: "DeveloperProfile", entityId: updated.id, metadata: { fields: Object.keys(dto) }, ipAddress: ip },
          tx,
        );
        return updated;
      });
      return toView(row);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ApiError(HttpStatus.CONFLICT, "DISPLAY_NAME_TAKEN", "That display name is taken");
      }
      throw error;
    }
  }
}
