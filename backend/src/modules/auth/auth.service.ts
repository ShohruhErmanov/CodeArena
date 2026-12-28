import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import type { SessionClaims } from "../../common/auth/session.js";
import { APP_CONFIG, type AppConfig } from "../../config/env.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { WalletService } from "../economy/wallet.service.js";
import type { LoginDto, RegisterDto } from "./dto/auth.dto.js";
import { newAccount } from "./new-account.js";
import { DUMMY_HASH_PROMISE, hashPassword, verifyPassword } from "./password.js";

export interface SessionResult {
  token: string;
  userId: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly wallets: WalletService,
    private readonly identities: CareerIdentityService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Creates the account, its developer profile (Intern rank), the first career event,
   * the wallet with its starting balance, the career identity, the starter home and the introduction to the city
   * in one transaction. Role is always STUDENT: elevated roles are granted only by an operator (scripts/grant-role) and are audited.
   */
  async register(dto: RegisterDto, ip: string | null): Promise<SessionResult> {
    const passwordHash = await hashPassword(dto.password);
    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const intern = await tx.developerRank.findUniqueOrThrow({ where: { code: "INTERN" } });
        const created = await tx.user.create({
          data: newAccount({ email: dto.email, passwordHash, displayName: dto.displayName, internRankId: intern.id }),
          select: { id: true, tokenVersion: true },
        });
        await this.audit.record({ actorUserId: created.id, action: "USER_REGISTERED", entityType: "User", entityId: created.id, ipAddress: ip }, tx);
        await this.wallets.open(tx, created.id);
        await this.identities.open(tx, created.id);
        // Only accounts made here are new players: the city introduces itself to them.
        await tx.playerOnboarding.create({ data: { userId: created.id } });
        return created;
      });
      return { token: await this.sign({ sub: user.id, tv: user.tokenVersion }), userId: user.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const target = String((error.meta as { target?: unknown } | undefined)?.target ?? error.message);
        if (target.includes("display_name")) throw new ApiError(HttpStatus.CONFLICT, "DISPLAY_NAME_TAKEN", "That display name is taken");
        throw new ApiError(HttpStatus.CONFLICT, "EMAIL_TAKEN", "An account with this email already exists");
      }
      throw error;
    }
  }

  /** Same response and similar timing whether the email exists or not. */
  async login(dto: LoginDto, ip: string | null): Promise<SessionResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true, passwordHash: true, status: true, tokenVersion: true },
    });
    const valid = await verifyPassword(dto.password, user?.passwordHash ?? (await DUMMY_HASH_PROMISE));
    if (!user || !valid) {
      await this.audit.record({
        actorUserId: user?.id ?? null,
        action: "USER_LOGIN_FAILED",
        entityType: "User",
        entityId: user?.id ?? "unknown",
        ipAddress: ip,
      });
      throw new ApiError(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email or password is incorrect");
    }
    if (user.status !== "ACTIVE") throw new ApiError(HttpStatus.FORBIDDEN, "ACCOUNT_SUSPENDED", "This account is suspended");
    await this.audit.record({ actorUserId: user.id, action: "USER_LOGGED_IN", entityType: "User", entityId: user.id, ipAddress: ip });
    return { token: await this.sign({ sub: user.id, tv: user.tokenVersion }), userId: user.id };
  }

  /** Revokes every session of the user (token version bump), not just this browser's cookie. */
  async logout(userId: string, ip: string | null): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
      await this.audit.record({ actorUserId: userId, action: "USER_LOGGED_OUT", entityType: "User", entityId: userId, ipAddress: ip }, tx);
    });
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        profile: { select: { id: true, displayName: true, avatar: true, rank: { select: { code: true, level: true, title: true } } } },
      },
    });
    return user;
  }

  get sessionTtlSeconds(): number {
    return this.config.sessionTtlSeconds;
  }

  private sign(claims: SessionClaims): Promise<string> {
    return this.jwt.signAsync({ ...claims });
  }
}
