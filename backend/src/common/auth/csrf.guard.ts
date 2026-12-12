import { HttpStatus, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { ApiError } from "../http/api-error.js";
import { CSRF_HEADER } from "./session.js";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * State-changing requests must send `X-CodeArena-Request: 1`. Browsers cannot add
 * custom headers to cross-site form posts, and CORS blocks them for scripts on
 * other origins, so this stops CSRF even if a SameSite cookie is ever relaxed.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE.has(request.method)) return true;
    if (request.get(CSRF_HEADER) === "1") return true;
    throw new ApiError(HttpStatus.FORBIDDEN, "CSRF_HEADER_MISSING", `Missing ${CSRF_HEADER} header`);
  }
}
