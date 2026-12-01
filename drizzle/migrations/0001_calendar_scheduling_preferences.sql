ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS work_start text NOT NULL DEFAULT '08:00',
  ADD COLUMN IF NOT EXISTS work_end text NOT NULL DEFAULT '20:00',
  ADD COLUMN IF NOT EXISTS work_days integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5],
  ADD COLUMN IF NOT EXISTS focus_categories text[] NOT NULL DEFAULT ARRAY['Other']::text[],
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT '';
COMMENT ON COLUMN public.profiles.timezone IS 'IANA scheduling time zone; empty uses the current device time zone until explicitly saved.';