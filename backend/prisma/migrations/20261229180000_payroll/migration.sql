-- Career simulator, phase 6: payslips. Additive only: no existing table changes and no row is written.

-- AlterEnum
-- (the new value is not used in this migration, so it is safe inside its transaction)
ALTER TYPE "AuditAction" ADD VALUE 'PAYROLL_PAID';

-- CreateTable
CREATE TABLE "payroll_records" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "sprint_id" UUID NOT NULL,
    "items" JSONB NOT NULL,
    "amount" INTEGER NOT NULL,
    "payable_at" TIMESTAMPTZ(3) NOT NULL,
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payroll_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payroll_records_sprint_id_key" ON "payroll_records"("sprint_id");

-- CreateIndex
CREATE INDEX "payroll_records_user_id_payable_at_idx" ON "payroll_records"("user_id", "payable_at");

-- AddForeignKey
ALTER TABLE "payroll_records" ADD CONSTRAINT "payroll_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payroll_records" ADD CONSTRAINT "payroll_records_sprint_id_fkey" FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payroll_records" ADD CONSTRAINT "payroll_records_amount_check" CHECK ("amount" > 0);
ALTER TABLE "payroll_records" ADD CONSTRAINT "payroll_records_paid_check" CHECK ("paid_at" IS NULL OR "paid_at" >= "payable_at");
-- Looked at every minute: what still waits for its day.
CREATE INDEX "payroll_records_waiting" ON "payroll_records"("payable_at") WHERE "paid_at" IS NULL;

-- A payslip is written once. Only its payment may be added, once.
CREATE FUNCTION "guard_payroll_record"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD."paid_at" IS NULL AND NEW."paid_at" IS NOT NULL
     AND to_jsonb(NEW) - 'paid_at' = to_jsonb(OLD) - 'paid_at' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'payroll_records: only the payment of a waiting payslip may be added (% rejected)', TG_OP USING ERRCODE = 'insufficient_privilege';
END;
$$;
CREATE TRIGGER "payroll_records_guard" BEFORE UPDATE OR DELETE ON "payroll_records"
FOR EACH ROW EXECUTE FUNCTION "guard_payroll_record"();
