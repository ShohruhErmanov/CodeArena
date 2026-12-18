import { Module } from "@nestjs/common";
import { XpModule } from "../xp/xp.module.js";
import { PracticeController } from "./practice.controller.js";
import { PracticeService } from "./practice.service.js";

/**
 * HTML/CSS practice challenges (curriculum in prisma/seed-data/practice). Standalone:
 * it depends only on the XP ledger and the audit log, not on assessments or the 3D world.
 */
@Module({
  imports: [XpModule],
  controllers: [PracticeController],
  providers: [PracticeService],
})
export class PracticeModule {}
