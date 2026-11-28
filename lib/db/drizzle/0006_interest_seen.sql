ALTER TABLE "interests"
  ADD COLUMN IF NOT EXISTS "seen_at" timestamptz;
