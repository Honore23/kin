-- KINN privacy controls: timed discovery snooze and one-way hidden profiles.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS discovery_snoozed_until timestamptz;

CREATE TABLE IF NOT EXISTS public.hidden_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hidden_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_hidden_profile_pair UNIQUE (user_id, hidden_user_id),
  CONSTRAINT hidden_profiles_no_self CHECK (user_id <> hidden_user_id)
);

CREATE INDEX IF NOT EXISTS hidden_profiles_user_idx ON public.hidden_profiles(user_id);
CREATE INDEX IF NOT EXISTS hidden_profiles_hidden_user_idx ON public.hidden_profiles(hidden_user_id);

ALTER TABLE public.hidden_profiles ENABLE ROW LEVEL SECURITY;
