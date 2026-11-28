ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "activity_read_at" timestamptz;
