import { Module } from "@nestjs/common";
import { XpLedgerService } from "./xp-ledger.service.js";

/** XP grants through the append-only ledger. Imported by modules that reward XP. */
@Module({ providers: [XpLedgerService], exports: [XpLedgerService] })
export class XpModule {}
