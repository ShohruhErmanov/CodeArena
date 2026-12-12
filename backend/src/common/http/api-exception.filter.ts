import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { ThrottlerException } from "@nestjs/throttler";
import type { Response } from "express";
import { Prisma } from "../../generated/prisma/client.js";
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
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ApiExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toBody(exception);
    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    response.status(status).json(body);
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
