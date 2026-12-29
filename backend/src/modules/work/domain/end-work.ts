import type { Prisma } from "../../../generated/prisma/client.js";
import { OPEN_STATES } from "./ticket.js";

/** The job is over: what was not finished is dropped, and the sprint closes with what was. */
export async function endWork(tx: Prisma.TransactionClient, contractId: string): Promise<void> {
  await tx.ticketAssignment.updateMany({ where: { sprint: { contractId, state: "OPEN" }, state: { in: OPEN_STATES } }, data: { state: "CANCELLED" } });
  await tx.sprint.updateMany({ where: { contractId, state: "OPEN" }, data: { state: "CLOSED", closedAt: new Date() } });
}
