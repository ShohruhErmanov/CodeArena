import { serveWorker } from "@/lib/workerClient";
import type { SimplifyRequest } from "./farVersion";
import { loadSimplifier, simplifyPart, type PlainPart } from "./simplifyPart";

serveWorker<SimplifyRequest, PlainPart | "same" | "none">(async ({ part, options }) => {
  const simplifier = await loadSimplifier();
  if (!simplifier) return { result: "same" };
  const result = simplifyPart(part, simplifier, options);
  if (typeof result === "string") return { result };
  return { result, transfer: [result.index.buffer, ...Object.values(result.attributes).map((a) => a.values.buffer)] as Transferable[] };
});
