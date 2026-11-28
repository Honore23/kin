ALTER TABLE "payments"
  ADD COLUMN IF NOT EXISTS "metadata" jsonb,
  ADD COLUMN IF NOT EXISTS "reviewed_by" uuid;
