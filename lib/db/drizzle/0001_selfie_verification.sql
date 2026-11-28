ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "selfie_path" text,
  ADD COLUMN IF NOT EXISTS "selfie_status" text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS "selfie_review_by" uuid,
  ADD COLUMN IF NOT EXISTS "selfie_reviewed_at" timestamptz;
