import { Module } from "@nestjs/common";
import { EconomyModule } from "../economy/economy.module.js";
import { XpModule } from "../xp/xp.module.js";
import { GradingModule } from "./grading/grading.module.js";
import { PracticeController } from "./practice.controller.js";
import { PracticeService } from "./practice.service.js";

/**
 * HTML, CSS and JavaScript practice challenges (curriculum in prisma/seed-data/practice).
 * Depends on the XP ledger, the audit log and the shared code grader, not on assessments or the 3D world.
 */
@Module({
  imports: [XpModule, EconomyModule, GradingModule],
  controllers: [PracticeController],
  providers: [PracticeService],
})
export class PracticeModule {}
