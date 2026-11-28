CREATE TABLE IF NOT EXISTS "account_appeals" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
  "explanation" text NOT NULL,
  "status" text NOT NULL DEFAULT 'pending',
  "reviewed_by" uuid REFERENCES "profiles"("id"),
  "review_note" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "reviewed_at" timestamptz
);
