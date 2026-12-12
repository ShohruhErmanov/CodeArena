/** A list response with pagination metadata: serialised as { data: items, meta }. */
export class Paginated<T> {
  constructor(
    readonly items: T[],
    readonly meta: { page: number; pageSize: number; total: number },
  ) {}
}
