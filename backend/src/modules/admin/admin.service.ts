import { Injectable } from "@nestjs/common";
import type { PracticeTrack } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

export interface TrackOverview {
  track: PracticeTrack;
  lessons: number;
  challenges: number;
  submissions: number;
  completions: number;
}

/** Read-only totals for administrators. Counts only: no personal data. */
@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const [total, admins, suspended, lessons] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } } }),
      this.prisma.user.count({ where: { status: "SUSPENDED" } }),
      this.prisma.practiceLesson.findMany({
        where: { track: { not: null }, challenges: { some: { isActive: true } } },
        orderBy: { number: "asc" },
        select: {
          track: true,
          challenges: { where: { isActive: true }, select: { _count: { select: { submissions: true, completions: true } } } },
        },
      }),
    ]);

    const tracks = new Map<PracticeTrack, TrackOverview>();
    for (const { track, challenges } of lessons) {
      if (track === null) continue;
      const row = tracks.get(track) ?? { track, lessons: 0, challenges: 0, submissions: 0, completions: 0 };
      row.lessons++;
      row.challenges += challenges.length;
      for (const { _count } of challenges) {
        row.submissions += _count.submissions;
        row.completions += _count.completions;
      }
      tracks.set(track, row);
    }
    return { users: { total, admins, suspended }, practice: [...tracks.values()] };
  }
}
