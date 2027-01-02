import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { CoinTransactionType, Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { APP_CONFIG, type AppConfig } from "../../config/env.js";

type Tx = Prisma.TransactionClient;

/** What a transaction was for: clients word it by source and code, `description` is its English text. */
export interface CoinReason {
  source: "REGISTRATION" | "PRACTICE_CHALLENGE" | "PRACTICE_FIRST_TRY" | "PRACTICE_LESSON" | "SKILL_LEVEL" | "PROMOTION" | "JOB" | "VEHICLE" | "PRODUCT" | "REPAINT" | "TUTORIAL" | "PAYROLL" | "HOME" | "FURNITURE" | "ITEM";
  code: string;
  description: string;
}
export interface CoinMovement extends CoinReason {
  userId: string;
  /** Positive integer decided by the server (never by the client). */
  amount: number;
  /** Names this one reward or payment for good. */
  key: string;
}
type PaymentType = Extract<CoinTransactionType, "PURCHASE" | "SERVICE_PAYMENT">;
type IncomeType = Exclude<CoinTransactionType, PaymentType | "INITIAL_BALANCE">;

/**
 * The only code path that changes CA Coins. Every change locks the wallet, updates it and appends one coin_transactions
 * row in the caller's transaction. The lock makes changes of one wallet wait for each other, and the unique idempotency
 * key lets each reward and payment happen once.
 */
@Injectable()
export class WalletService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  /**
   * Opens the wallet with the starting balance unless there is one: at registration, and for accounts older than the
   * economy the first time their wallet is needed. The primary key lets it happen once per account.
   */
  async open(tx: Tx, userId: string): Promise<void> {
    const amount = this.config.startingBalance;
    const opened = await tx.wallet.createMany({ data: [{ userId, balance: amount, openingBalance: amount }], skipDuplicates: true });
    if (opened.count === 0) return;
    await tx.coinTransaction.create({
      data: { userId, type: "INITIAL_BALANCE", amount, balanceAfter: amount, description: "Starting balance", source: "REGISTRATION", code: "starting-balance", idempotencyKey: `initial:${userId}` },
    });
  }

  /** Opens the wallet if need be and holds it until the transaction ends. Also what serialises one player's purchases and shifts. */
  async lock(tx: Tx, userId: string): Promise<number> {
    await this.open(tx, userId);
    const [wallet] = await tx.$queryRaw<{ balance: number }[]>`SELECT balance FROM wallets WHERE user_id = ${userId}::uuid FOR UPDATE`;
    if (!wallet) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Wallet not found");
    return wallet.balance;
  }

  /** Pays the player. Returns the amount, or 0 when this very reward was paid before. */
  async earn(tx: Tx, type: IncomeType, movement: CoinMovement): Promise<number> {
    return (await this.move(tx, type, movement, 1)) ? movement.amount : 0;
  }

  /** Takes a payment, or throws INSUFFICIENT_FUNDS. False when this very payment was made before: nothing is taken again. */
  spend(tx: Tx, type: PaymentType, movement: CoinMovement): Promise<boolean> {
    return this.move(tx, type, movement, -1);
  }

  private async move(tx: Tx, type: CoinTransactionType, { userId, amount, key, source, code, description }: CoinMovement, sign: 1 | -1): Promise<boolean> {
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Coin movements must be positive integers");
    const balance = await this.lock(tx, userId);
    if (await tx.coinTransaction.findUnique({ where: { idempotencyKey: key }, select: { id: true } })) return false;
    const balanceAfter = balance + sign * amount;
    if (balanceAfter < 0) throw new ApiError(HttpStatus.CONFLICT, "INSUFFICIENT_FUNDS", "You do not have enough CA Coins", { missing: -balanceAfter });
    await tx.wallet.update({ where: { userId }, data: { balance: balanceAfter, ...(sign > 0 ? { totalEarned: { increment: amount } } : { totalSpent: { increment: amount } }) } });
    await tx.coinTransaction.create({ data: { userId, type, amount: sign * amount, balanceAfter, description: description.slice(0, 200), source, code: code.slice(0, 80), idempotencyKey: key } });
    return true;
  }
}
