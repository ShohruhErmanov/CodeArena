import { Module } from "@nestjs/common";
import { RunnerModule } from "../assessments/runner/runner.module.js";
import { EconomyModule } from "../economy/economy.module.js";
import { XpModule } from "../xp/xp.module.js";
import { PracticeController } from "./practice.controller.js";
import { PracticeService } from "./practice.service.js";

/**
 * HTML, CSS and JavaScript practice challenges (curriculum in prisma/seed-data/practice).
 * Depends on the XP ledger, the audit log and the shared sandbox runner (JavaScript
 * only), not on assessments or the 3D world.
 */
@Module({
  imports: [XpModule, EconomyModule, RunnerModule],
  controllers: [PracticeController],
  providers: [PracticeService],
})
export class PracticeModule {}
