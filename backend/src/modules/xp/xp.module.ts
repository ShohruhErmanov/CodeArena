import { Module } from "@nestjs/common";
import { RepLedgerService } from "./rep-ledger.service.js";
import { XpLedgerService } from "./xp-ledger.service.js";

/** XP and REP grants through their append-only ledgers. Imported by modules that reward either. */
@Module({ providers: [XpLedgerService, RepLedgerService], exports: [XpLedgerService, RepLedgerService] })
export class XpModule {}
