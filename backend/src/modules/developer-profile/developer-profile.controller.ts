import { Body, Controller, Get, Patch, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { DeveloperProfileService } from "./developer-profile.service.js";
import { UpdateProfileDto } from "./dto/profile.dto.js";

@ApiTags("developer")
@ApiCookieAuth("ca_session")
@Controller("developer/profile")
export class DeveloperProfileController {
  constructor(private readonly profiles: DeveloperProfileService) {}

  @Get()
  @ApiOperation({ summary: "Your developer profile" })
  get(@CurrentUser() user: RequestUser) {
    return this.profiles.getOwn(user.id);
  }

  @Patch()
  @ApiOperation({ summary: "Update display name, headline or avatar (other fields are rejected)" })
  update(@CurrentUser() user: RequestUser, @Body() dto: UpdateProfileDto, @Req() req: Request) {
    return this.profiles.updateOwn(user.id, dto, req.ip ?? null);
  }
}
