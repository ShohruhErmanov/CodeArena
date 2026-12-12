import { HttpStatus, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { ApiError } from "../http/api-error.js";
import { IS_PUBLIC } from "./decorators.js";
import { SessionService } from "./session.service.js";

/**
 * Global authentication for every non-@Public endpoint. Role, status and token
 * version are read from the database on each request (SessionService), so a role
 * change, suspension or logout takes effect immediately.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest<Request>();
    const user = await this.sessions.resolve(request);
    if (!user) throw new ApiError(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Sign in to continue");
    request.user = user;
    return true;
  }
}
