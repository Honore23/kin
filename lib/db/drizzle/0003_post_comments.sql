CREATE TABLE IF NOT EXISTS "post_comments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "post_id" uuid NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
  "author_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE CASCADE,
  "text" varchar(300) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "post_comments_post_created_idx"
  ON "post_comments" ("post_id", "created_at");
