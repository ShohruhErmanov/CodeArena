import { Controller, Get, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { RequestLocale, type Locale } from "../../common/i18n/locale.js";
import { PayrollService } from "./payroll.service.js";

/** Reading only: what is paid, and when, follows from accepted work. No request names an amount or asks for money. */
@ApiTags("payroll")
@ApiCookieAuth("ca_session")
@Controller("payroll")
export class PayrollController {
  constructor(private readonly payroll: PayrollService) {}

  @Get()
  @ApiOperation({ summary: "Your payslips, newest first, with every line, and what is still waiting for its day" })
  list(@CurrentUser() user: RequestUser, @RequestLocale() locale: Locale, @Req() req: Request) {
    return this.payroll.list(user.id, req.ip ?? null, locale);
  }
}
