import { createParamDecorator, SetMetadata, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import type { UserRole } from "../../generated/prisma/client.js";
import type { RequestUser } from "./request-user.js";

export const IS_PUBLIC = "codearena:isPublic";
export const ROLES = "codearena:roles";

/** Endpoint does not require a session. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Endpoint requires one of these roles (checked by RolesGuard, server-side). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES, roles);

/** Injects the authenticated user; only valid on non-public endpoints. */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): RequestUser => {
  const request = context.switchToHttp().getRequest<Request>();
  if (!request.user) throw new Error("CurrentUser used on an unauthenticated route");
  return request.user;
});
