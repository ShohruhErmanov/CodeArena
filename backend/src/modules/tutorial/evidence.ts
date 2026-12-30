import type { Prisma } from "../../generated/prisma/client.js";

/** Steps of learning and of the daily work that the records prove: a solved challenge, confirmed skills, the first sprint and its pay. */
export async function learningSteps(db: Prisma.TransactionClient, userId: string): Promise<Set<string>> {
  // One after the other: on a transaction queries share one connection.
  const solved = await db.practiceCompletion.count({ where: { userId } });
  const skills = await db.developerSkill.count({ where: { userId } });
  const sprints = await db.sprint.count({ where: { contract: { userId } } });
  const tickets = await db.ticketAssignment.count({ where: { userId, state: "COMPLETED" } });
  const paid = await db.payrollRecord.count({ where: { userId, paidAt: { not: null } } });
  return new Set([
    ...(solved > 0 ? ["solve-challenge"] : []),
    ...(skills > 0 ? ["prove-skill"] : []),
    ...(skills > 1 ? ["prove-second-skill"] : []),
    ...(sprints > 0 ? ["start-sprint"] : []),
    ...(tickets > 0 ? ["finish-ticket"] : []),
    ...(paid > 0 ? ["get-paid"] : []),
  ]);
}
