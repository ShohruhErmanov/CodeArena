import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { PAYROLL } from "../../src/config/economy.js";
import { findTicket } from "../../src/modules/work/content/index.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";
import { at, board, complete, count, employee, ok, plan, send, submit, type Ticket } from "./work-client.js";

/** Salaries end to end: accepted work becomes a payslip, and a payslip is paid once. */
const baseUrl = inject("baseUrl");

interface Payslip { id: string; sprint: number; amount: number; payableAt: string; paidAt: string | null; items: { kind: string; ticket?: string; title?: string; amount: number }[] }
interface Payroll { paid: number; waiting: number; payslips: Payslip[] }
const payroll = (client: ApiClient) => ok<Payroll>(client, "GET", "/payroll");
const balance = async (client: ApiClient) => (await ok<{ balance: number }>(client, "GET", "/economy/wallet")).balance;

/** As if the time until payday had gone by. The database itself refuses such a change, so its guard is put aside for it. */
async function daysPass(userId: string) {
  await sql("ALTER TABLE payroll_records DISABLE TRIGGER payroll_records_guard");
  try {
    await sql("UPDATE payroll_records SET payable_at = now() - interval '1 minute' WHERE user_id = $1 AND paid_at IS NULL", [userId]);
  } finally {
    await sql("ALTER TABLE payroll_records ENABLE TRIGGER payroll_records_guard");
  }
}
/** Every row continues the last one, and the wallet is their sum. */
async function expectBalanced(userId: string) {
  const rows = await sql<{ amount: number; balance_after: number }>("SELECT amount, balance_after FROM coin_transactions WHERE user_id = $1 ORDER BY id", [userId]);
  let sum = 0;
  for (const row of rows) expect(row.balance_after).toBe((sum += row.amount));
  expect((await sql<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [userId]))[0]!.balance).toBe(sum);
}
const agreed = async (contract: string) => (await sql<{ pay: number; ticket_bonus: number }>("SELECT pay, ticket_bonus FROM employment_contracts WHERE id = $1", [contract]))[0]!;

describe("salaries", () => {
  it("pay a closed sprint once, the next one when its day has come, and the last one after resigning", async () => {
    const { client, userId, contract } = await employee("tangachi-fullstack-junior");
    const { pay, ticket_bonus: bonus } = await agreed(contract);
    const start = await balance(client);
    expect(await payroll(client)).toMatchObject({ paid: 0, waiting: 0, payslips: [] });

    // One ticket goes back once: still a clean sprint. The last merge comes three times at once.
    const first = ["tangachi-fee", "tangachi-hidden-card", "tangachi-same-number"];
    await plan(client, first);
    await ok(client, "POST", `${at(first[0]!)}/start`);
    expect((await submit(client, first[0]!, [findTicket(first[0]!)!.files[0]!.starter])).data.state).toBe("CHANGES_REQUESTED");
    expect((await submit(client, first[0]!)).data.state).toBe("APPROVED");
    await ok(client, "POST", `${at(first[0]!)}/merge`);
    await complete(client, first[1]!);
    expect(await balance(client)).toBe(start);
    await ok(client, "POST", `${at(first[2]!)}/start`);
    expect((await submit(client, first[2]!)).data.state).toBe("APPROVED");
    const merges = await Promise.all([1, 2, 3].map(() => send<Ticket>(client, "POST", `${at(first[2]!)}/merge`)));
    expect(merges.map((m) => m.status).sort()).toEqual([200, 409, 409]);

    const clean = pay + 3 * bonus + Math.round((pay * PAYROLL.performancePercent) / 100);
    expect(await balance(client)).toBe(start + clean);
    client.language = "uz";
    const { payslips: [slip], ...sums } = await payroll(client);
    client.language = "en";
    expect(sums).toMatchObject({ paid: clean, waiting: 0 });
    expect(slip).toMatchObject({ sprint: 1, amount: clean, paidAt: expect.any(String) as string });
    expect(slip!.items.map((i) => i.kind)).toEqual(["BASE", "TICKET", "TICKET", "TICKET", "PERFORMANCE"]);
    expect(slip!.items.filter((i) => i.ticket).map((i) => i.title)).toEqual(first.map((code) => findTicket(code)!.title.uz));
    expect((await sql("SELECT type, source, code, description, amount FROM coin_transactions WHERE user_id = $1 AND type = 'SALARY'", [userId]))).toEqual([{ type: "SALARY", source: "PAYROLL", code: "1", description: "Tangachi", amount: clean }]);
    expect((await board(client)).past[0]).toMatchObject({ payslip: { amount: clean } });

    // Closed the same day with one ticket of three: a share, and it waits.
    await plan(client, ["tangachi-minus-five", "tangachi-pay-twice", "tangachi-correction"]);
    await complete(client, "tangachi-minus-five");
    await ok(client, "POST", "/work/sprints/close");
    const share = Math.round(pay / 3) + bonus;
    const waiting = await payroll(client);
    expect(waiting).toMatchObject({ paid: clean, waiting: share, payslips: [{ sprint: 2, amount: share, paidAt: null }, { sprint: 1 }] });
    expect(Date.parse(waiting.payslips[0]!.payableAt) - Date.parse(waiting.payslips[1]!.payableAt)).toBe(PAYROLL.hoursBetween * 3_600_000);
    expect(await balance(client)).toBe(start + clean);
    await daysPass(userId);
    const reads = await Promise.all(Array.from({ length: 5 }, () => payroll(client)));
    for (const read of reads) expect(read.payslips).toHaveLength(2);
    expect(await payroll(client)).toMatchObject({ paid: clean + share, waiting: 0 });
    expect(await balance(client)).toBe(start + clean + share);

    // Resigning in the middle of a sprint: what was merged is paid, what was not is not.
    await plan(client, ["tangachi-receipt-date", "tangachi-pay-twice", "tangachi-correction"]);
    await complete(client, "tangachi-correction");
    await ok(client, "POST", `${at("tangachi-pay-twice")}/start`);
    expect((await submit(client, "tangachi-pay-twice")).data.state).toBe("APPROVED");
    await ok(client, "POST", "/employment/resign");
    expect(await payroll(client)).toMatchObject({ waiting: share, payslips: [{ sprint: 3, amount: share }, {}, {}] });
    await daysPass(userId);
    expect(await payroll(client)).toMatchObject({ paid: clean + 2 * share, waiting: 0 });

    await expectBalanced(userId);
    expect(await count("coin_transactions WHERE user_id = $1 AND source = 'PAYROLL'", userId)).toBe(3);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'PAYROLL_PAID'", userId)).toBe(3);
    expect(await count("notifications WHERE user_id = $1 AND type = 'SALARY_PAID'", userId)).toBe(3);
    // Every accepted ticket also brings XP and REP once, however often its merge was asked for.
    for (const ledger of ["xp_ledger", "rep_ledger"]) expect(await count(`${ledger} WHERE user_id = $1 AND source = 'WORK_TICKET'`, userId), ledger).toBe(5);
  }, 180_000);

  it("pay nothing without accepted work, and nothing on request", async () => {
    const { client, userId } = await employee("ishnavis-frontend-junior");
    const start = await balance(client);
    await plan(client, ["ishnavis-csv", "ishnavis-days-left", "ishnavis-may-open"]);
    await ok(client, "POST", `${at("ishnavis-csv")}/start`);
    await submit(client, "ishnavis-csv", [findTicket("ishnavis-csv")!.files[0]!.starter]);
    await ok(client, "POST", "/work/sprints/close");
    expect(await payroll(client)).toMatchObject({ paid: 0, waiting: 0, payslips: [] });
    expect((await board(client)).past[0]).toMatchObject({ completed: 0, payslip: null });
    for (const [method, path] of [["POST", "/payroll"], ["POST", "/payroll/pay"], ["PATCH", "/payroll"]] as const) expect((await send(client, method, path, { amount: 1_000_000 })).status).toBe(404);
    expect((await send(client, "POST", "/work/sprints", { tickets: ["ishnavis-csv", "ishnavis-days-left", "ishnavis-may-open"], pay: 99_999 })).status).toBe(400);
    expect(await balance(client)).toBe(start);
    await expectBalanced(userId);
  }, 60_000);

  it("are one's own business, and stay as they were written", async () => {
    expect((await new ApiClient(baseUrl).get("/payroll")).status).toBe(401);
    const { client, userId } = await employee("karvonsoy-frontend-junior");
    await plan(client, ["karvonsoy-readable-price", "karvonsoy-empty-basket", "karvonsoy-apostrophe-search"]);
    await complete(client, "karvonsoy-readable-price");
    await ok(client, "POST", "/work/sprints/close");
    expect((await payroll(client)).payslips).toHaveLength(1);
    expect((await payroll((await registeredClient(baseUrl, "daily")).client)).payslips).toEqual([]);
    const [sprint] = await sql<{ sprint_id: string }>("SELECT sprint_id FROM payroll_records WHERE user_id = $1", [userId]);
    for (const change of ["UPDATE payroll_records SET amount = 1000000", "UPDATE payroll_records SET paid_at = NULL", "UPDATE payroll_records SET paid_at = now()", "DELETE FROM payroll_records"]) await expect(sql(change), change).rejects.toThrow(/payroll_records/);
    await expect(sql("INSERT INTO payroll_records (id, user_id, sprint_id, items, amount, payable_at) VALUES ($1, $2, $3, '[]', 5, now())", [randomUUID(), userId, sprint!.sprint_id])).rejects.toThrow(/sprint_id/);
  }, 60_000);
});
