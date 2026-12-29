import type { Prisma } from "../../../generated/prisma/client.js";
import { OPEN_STATES } from "./ticket.js";

/** The job is over: what was not finished is dropped, and the sprint closes with what was. Gives the sprint that was closed, to be paid. */
export async function endWork(tx: Prisma.TransactionClient, contractId: string): Promise<string | null> {
  const open = await tx.sprint.findFirst({ where: { contractId, state: "OPEN" }, select: { id: true } });
  if (!open) return null;
  await tx.ticketAssignment.updateMany({ where: { sprintId: open.id, state: { in: OPEN_STATES } }, data: { state: "CANCELLED" } });
  await tx.sprint.update({ where: { id: open.id }, data: { state: "CLOSED", closedAt: new Date() } });
  return open.id;
}
