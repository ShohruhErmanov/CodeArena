import { HttpStatus, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import type { UserRole } from "../../generated/prisma/client.js";
import { ApiError } from "../http/api-error.js";
import { ROLES } from "./decorators.js";

/** SUPER_ADMIN satisfies any role check; everyone else needs an explicit match. */
export function hasRole(role: UserRole, allowed: readonly UserRole[]): boolean {
  return role === "SUPER_ADMIN" || allowed.includes(role);
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES, [context.getHandler(), context.getClass()]);
    if (!allowed || allowed.length === 0) return true;
    const user = context.switchToHttp().getRequest<Request>().user;
    if (user && hasRole(user.role, allowed)) return true;
    throw new ApiError(HttpStatus.FORBIDDEN, "FORBIDDEN", "You do not have permission for this action");
  }
}
