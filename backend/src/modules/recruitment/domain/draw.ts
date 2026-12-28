import { createHash } from "node:crypto";

/**
 * Takes `count` of `items`: first those the player has not met, then in an order that belongs to this application. No dice: the
 * same application draws the same again.
 */
export function draw<T extends { code: string }>(items: readonly T[], count: number, seed: string, met: ReadonlySet<string>): T[] {
  const place = (code: string) => createHash("sha256").update(`${seed}:${code}`).digest("hex");
  return items
    .map((item) => ({ item, key: `${met.has(item.code) ? 1 : 0}${place(item.code)}` }))
    .sort((a, b) => (a.key < b.key ? -1 : 1))
    .slice(0, count)
    .map(({ item }) => item);
}
