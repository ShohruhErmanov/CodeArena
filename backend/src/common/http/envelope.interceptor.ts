import { Injectable, type CallHandler, type ExecutionContext, type NestInterceptor } from "@nestjs/common";
import { map, type Observable } from "rxjs";
import { Paginated } from "./envelope.js";

/** Every successful response is { data } or, for lists, { data, meta }. */
@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((value: unknown) => (value instanceof Paginated ? { data: value.items, meta: value.meta } : { data: value ?? null })),
    );
  }
}
