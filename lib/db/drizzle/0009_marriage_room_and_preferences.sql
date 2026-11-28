ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "preferred_gender" text NOT NULL DEFAULT 'any',
  ADD COLUMN IF NOT EXISTS "preferred_min_age" smallint NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS "preferred_max_age" smallint NOT NULL DEFAULT 99,
  ADD COLUMN IF NOT EXISTS "preferred_distance_km" integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS "marriage_room_until" timestamptz;

ALTER TABLE "interests"
  ADD COLUMN IF NOT EXISTS "introduction" text;
