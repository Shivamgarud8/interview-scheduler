ALTER TABLE public.interviews ADD COLUMN IF NOT EXISTS batch text;

ALTER TABLE public.interviews DROP CONSTRAINT IF EXISTS interviews_batch_check;
ALTER TABLE public.interviews ADD CONSTRAINT interviews_batch_check
  CHECK (batch IS NULL OR batch IN ('full_stack','mca','data_science','startup_classic'));