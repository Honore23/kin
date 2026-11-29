-- Optional lifestyle compatibility answers. NULL means the member skipped the question.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS lifestyle_drinking text[],
  ADD COLUMN IF NOT EXISTS lifestyle_smoking text[],
  ADD COLUMN IF NOT EXISTS lifestyle_exercise text[],
  ADD COLUMN IF NOT EXISTS lifestyle_pets text[];

COMMENT ON COLUMN public.profiles.lifestyle_drinking IS 'Optional self-described drinking habits; NULL means unanswered.';
COMMENT ON COLUMN public.profiles.lifestyle_smoking IS 'Optional self-described smoking habits; NULL means unanswered.';
COMMENT ON COLUMN public.profiles.lifestyle_exercise IS 'Optional exercise preferences; NULL means unanswered.';
COMMENT ON COLUMN public.profiles.lifestyle_pets IS 'Optional pet preferences; NULL means unanswered.';
