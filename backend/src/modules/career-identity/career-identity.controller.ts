import { Controller, Get } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { CareerIdentityService } from "./career-identity.service.js";

@ApiTags("career-identity")
@ApiCookieAuth("ca_session")
@Controller("career-identity")
export class CareerIdentityController {
  constructor(private readonly identities: CareerIdentityService) {}

  @Get()
  @ApiOperation({ summary: "Your employment level and status, and your home with what stands in it" })
  mine(@CurrentUser() user: RequestUser) {
    return this.identities.view(user.id);
  }
}
