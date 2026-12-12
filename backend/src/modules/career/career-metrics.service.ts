import { Injectable } from "@nestjs/common";
import type { CareerMetrics } from "./domain/promotion.js";

/**
 * Collects the verified inputs promotion depends on. Slice 1 has XP and REP;
 * each later slice replaces one placeholder with a real query (skills and
 * assessments in Slice 2, projects and review scores in Slice 4). Until then the
 * values are empty, so the requirements that use them are reported as unmet.
 */
@Injectable()
export class CareerMetricsService {
  collect(profile: { xp: number; rep: number }): Promise<CareerMetrics> {
    return Promise.resolve({
      xp: profile.xp,
      rep: profile.rep,
      verifiedSkillLevels: [],
      verifiedProjects: 0,
      averageCodeQuality: null,
      passedTechnicalAssessment: false,
      activeWeeks: 0,
      mentorApproved: false,
    });
  }
}
