import { Controller, Get } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Roles } from "../../common/auth/decorators.js";
import { AdminService } from "./admin.service.js";

@ApiTags("admin")
@ApiCookieAuth("ca_session")
@Controller("admin")
@Roles("ADMIN")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("overview")
  @ApiOperation({ summary: "Totals for the admin dashboard: accounts and practice content per topic (ADMIN, SUPER_ADMIN)" })
  overview() {
    return this.admin.overview();
  }
}
