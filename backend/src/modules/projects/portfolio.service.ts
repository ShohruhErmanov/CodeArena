import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { DISPLAY_NAME_PATTERN } from "../auth/dto/auth.dto.js";
import { readAvatar } from "../developer-profile/domain/avatar.js";
import { notFound, PROJECT_SELECT, toPublicView } from "./project-views.js";

/** The only projects that are ever public. */
const PUBLIC_PROJECT = { visibility: "PUBLIC", status: "PUBLISHED" } satisfies Prisma.ProjectWhereInput;

/**
 * Public developer portfolios. Profiles were private before this slice, so a
 * portfolio exists only while the developer has at least one PUBLIC, PUBLISHED
 * project: making a project public is the opt-in. Unknown names and developers
 * without public projects get the same 404, so the endpoint cannot be used to
 * discover accounts. Never returned: email, user or profile ids, role, XP, REP,
 * drafts, private or archived projects, submissions, feedback or audit data.
 */
@Injectable()
export class PortfolioService {
  constructor(private readonly prisma: PrismaService) {}

  async profile(name: string) {
    const owner = await this.owner(name);
    return {
      displayName: owner.displayName,
      headline: owner.headline,
      avatar: readAvatar(owner.avatar),
      rank: owner.rank,
      publicProjects: owner.publicProjects,
    };
  }

  async projects(name: string, page: number, pageSize: number) {
    const owner = await this.owner(name);
    const where: Prisma.ProjectWhereInput = { ownerId: owner.userId, ...PUBLIC_PROJECT };
    const rows = await this.prisma.project.findMany({ where, orderBy: [{ publishedAt: "desc" }, { id: "asc" }], skip: (page - 1) * pageSize, take: pageSize, select: PROJECT_SELECT });
    return new Paginated(rows.map(toPublicView), { page, pageSize, total: owner.publicProjects });
  }

  async project(name: string, projectId: string) {
    const owner = await this.owner(name);
    const row = await this.prisma.project.findFirst({ where: { id: projectId, ownerId: owner.userId, ...PUBLIC_PROJECT }, select: PROJECT_SELECT });
    if (!row) throw notFound();
    return toPublicView(row);
  }

  private async owner(name: string) {
    if (!DISPLAY_NAME_PATTERN.test(name)) throw notFound("Portfolio");
    const profile = await this.prisma.developerProfile.findUnique({
      where: { displayNameKey: name.toLowerCase() },
      select: { userId: true, displayName: true, headline: true, avatar: true, rank: { select: { code: true, level: true, title: true } }, user: { select: { status: true } } },
    });
    if (!profile || profile.user.status !== "ACTIVE") throw notFound("Portfolio");
    const publicProjects = await this.prisma.project.count({ where: { ownerId: profile.userId, ...PUBLIC_PROJECT } });
    if (publicProjects === 0) throw notFound("Portfolio");
    return { ...profile, publicProjects };
  }
}
