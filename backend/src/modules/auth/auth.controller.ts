import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { CurrentUser, Public } from "../../common/auth/decorators.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { SESSION_COOKIE } from "../../common/auth/session.js";
import { SessionService } from "../../common/auth/session.service.js";
import { APP_CONFIG, type AppConfig } from "../../config/env.js";
import { AuthService } from "./auth.service.js";
import { LoginDto, RegisterDto } from "./dto/auth.dto.js";

const authLimit = () => ({ default: { limit: Number(process.env.AUTH_RATE_LIMIT ?? 10), ttl: 60_000 } });

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Public()
  @Throttle(authLimit())
  @Post("register")
  @ApiOperation({ summary: "Create an account and developer profile; starts a session" })
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.register(dto, req.ip ?? null);
    this.setCookie(res, session.token);
    return this.auth.me(session.userId);
  }

  @Public()
  @Throttle(authLimit())
  @HttpCode(200)
  @Post("login")
  @ApiOperation({ summary: "Sign in; sets the httpOnly session cookie" })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.login(dto, req.ip ?? null);
    this.setCookie(res, session.token);
    return this.auth.me(session.userId);
  }

  @HttpCode(200)
  @Post("logout")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "Sign out everywhere (revokes all sessions)" })
  async logout(@CurrentUser() user: RequestUser, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(user.id, req.ip ?? null);
    res.clearCookie(SESSION_COOKIE, this.cookieOptions());
    return { signedOut: true };
  }

  @Public()
  @Get("session")
  @ApiOperation({ summary: "The signed-in user, or null for visitors (never 401)" })
  async session(@Req() req: Request) {
    const user = await this.sessions.resolve(req);
    return user ? this.auth.me(user.id) : null;
  }

  @Get("me")
  @ApiCookieAuth("ca_session")
  @ApiOperation({ summary: "The signed-in user" })
  me(@CurrentUser() user: RequestUser) {
    return this.auth.me(user.id);
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: this.config.nodeEnv === "production",
      path: "/api",
    };
  }

  private setCookie(res: Response, token: string): void {
    res.cookie(SESSION_COOKIE, token, { ...this.cookieOptions(), maxAge: this.auth.sessionTtlSeconds * 1000 });
  }
}
