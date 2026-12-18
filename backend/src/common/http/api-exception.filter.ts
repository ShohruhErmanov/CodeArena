import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { ThrottlerException } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { Prisma } from "../../generated/prisma/client.js";
import { localizeMessage } from "../i18n/api-messages.js";
import { localeOf, type Locale } from "../i18n/locale.js";
import type { ApiErrorCode } from "./api-error.js";

interface ErrorBody {
  error: { code: ApiErrorCode | string; message: string; details?: unknown };
}

const STATUS_CODES: Partial<Record<number, ApiErrorCode>> = {
  400: "VALIDATION_FAILED",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  429: "RATE_LIMITED",
};

/**
 * Maps every error to { error: { code, message, details? } }. Unknown errors become
 * a generic 500: stack traces and database details are logged, never returned.
 * `message` (and validation details) follow the request's Accept-Language; `code` never
 * changes, so clients branch on the code, not the text.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ApiExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const { status, body } = this.toBody(exception);
    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    response.status(status).json(localizeBody(body, localeOf(http.getRequest<Request>())));
  }

  private toBody(exception: unknown): { status: number; body: ErrorBody } {
    if (exception instanceof ThrottlerException) {
      return { status: 429, body: { error: { code: "RATE_LIMITED", message: "Too many requests. Try again in a minute." } } };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      if (typeof payload === "object" && payload !== null && "code" in payload) {
        const { code, message, details } = payload as { code: string; message: string; details?: unknown };
        return { status, body: { error: { code, message, ...(details === undefined ? {} : { details }) } } };
      }
      // Nest built-ins (ValidationPipe, NotFound...): normalise.
      const raw = typeof payload === "object" && payload !== null ? (payload as { message?: unknown }).message : payload;
      const messages = Array.isArray(raw) ? raw.map(String) : undefined;
      return {
        status,
        body: {
          error: {
            code: STATUS_CODES[status] ?? "INTERNAL_ERROR",
            message: messages ? "Request validation failed" : String(raw ?? exception.message),
            ...(messages ? { details: messages } : {}),
          },
        },
      };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === "P2002") {
      return { status: HttpStatus.CONFLICT, body: { error: { code: "CONFLICT", message: "This value is already in use" } } };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === "P2034") {
      // Serializable transaction lost a race (e.g. two promotion requests at once): safe to retry.
      return { status: HttpStatus.CONFLICT, body: { error: { code: "CONCURRENT_UPDATE", message: "Another request changed this data at the same time. Try again." } } };
    }
    return { status: 500, body: { error: { code: "INTERNAL_ERROR", message: "Something went wrong on our side" } } };
  }
}

/** Translates the message, validation details and eligibility reasons; leaves codes and other details as they are. */
function localizeBody(body: ErrorBody, locale: Locale): ErrorBody {
  if (locale === "en") return body;
  const { code, message, details } = body.error;
  return { error: { code, message: localizeMessage(locale, message), ...(details === undefined ? {} : { details: localizeDetails(details, locale) }) } };
}

function localizeDetails(details: unknown, locale: Locale): unknown {
  if (Array.isArray(details)) return details.map((item) => (typeof item === "string" ? localizeMessage(locale, item) : item));
  if (typeof details === "object" && details !== null && "reasons" in details && Array.isArray(details.reasons)) {
    const reasons = details.reasons.map((reason: unknown) =>
      typeof reason === "object" && reason !== null && "message" in reason && typeof reason.message === "string"
        ? { ...reason, message: localizeMessage(locale, reason.message) }
        : reason,
    );
    return { ...details, reasons };
  }
  return details;
}
