import { HttpStatus, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { PrismaService } from "../../prisma/prisma.service.js";
import { ApiError } from "../http/api-error.js";
import type { RequestUser } from "./request-user.js";
import { SESSION_COOKIE, type SessionClaims } from "./session.js";

/**
 * Resolves the session cookie to a user: JWT signature + expiry, then the user's
 * current role, status and token version from the database. Shared by the global
 * SessionGuard and the public session-probe endpoint, so there is one auth path.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  /** null when there is no valid session; throws only for a suspended account. */
  async resolve(request: Request): Promise<RequestUser | null> {
    const token = (request.cookies as Record<string, string> | undefined)?.[SESSION_COOKIE];
    if (!token) return null;
    let claims: SessionClaims;
    try {
      claims = await this.jwt.verifyAsync<SessionClaims>(token);
    } catch {
      return null;
    }
    const user = await this.prisma.user.findUnique({
      where: { id: claims.sub },
      select: { id: true, role: true, status: true, tokenVersion: true, profile: { select: { id: true } } },
    });
    if (!user || user.tokenVersion !== claims.tv) return null;
    if (user.status !== "ACTIVE") throw new ApiError(HttpStatus.FORBIDDEN, "ACCOUNT_SUSPENDED", "This account is suspended");
    return { id: user.id, role: user.role, profileId: user.profile?.id ?? null };
  }
}
