
-- Add scheduling fields to certifications table
ALTER TABLE public.certifications 
ADD COLUMN IF NOT EXISTS is_scheduled boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS scheduled_time timestamp with time zone;
