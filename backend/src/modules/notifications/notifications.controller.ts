import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { NotificationQuery } from "./dto.js";
import { NotificationsService } from "./notifications.service.js";

@ApiTags("notifications")
@ApiCookieAuth("ca_session")
@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: "Your messages, newest first, and how many are unread" })
  list(@CurrentUser() user: RequestUser, @Query() query: NotificationQuery) {
    return this.notifications.list(user.id, query);
  }

  @Post("read-all")
  @HttpCode(200)
  @ApiOperation({ summary: "Mark every message as read" })
  readAll(@CurrentUser() user: RequestUser) {
    return this.notifications.readAll(user.id);
  }

  @Post(":id/read")
  @HttpCode(200)
  @ApiOperation({ summary: "Mark one of your messages as read" })
  read(@CurrentUser() user: RequestUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.notifications.read(user.id, id);
  }
}
