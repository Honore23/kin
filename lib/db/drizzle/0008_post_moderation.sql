ALTER TABLE "posts"
  ADD COLUMN IF NOT EXISTS "moderation_status" text NOT NULL DEFAULT 'approved';

CREATE INDEX IF NOT EXISTS "posts_moderation_status_idx"
  ON "posts" ("moderation_status", "created_at");
