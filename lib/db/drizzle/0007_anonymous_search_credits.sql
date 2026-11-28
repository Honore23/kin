ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "anonymous_search_credits" integer NOT NULL DEFAULT 0;
