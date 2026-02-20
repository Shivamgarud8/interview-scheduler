
-- Add admin_status enum
CREATE TYPE public.admin_status AS ENUM ('pending', 'approved', 'rejected');

-- Add status column to user_roles
ALTER TABLE public.user_roles ADD COLUMN status admin_status NOT NULL DEFAULT 'pending';

-- Add approval_token for email-based approve/reject
ALTER TABLE public.user_roles ADD COLUMN approval_token uuid DEFAULT gen_random_uuid();

-- Insert super admin role for existing user
INSERT INTO public.user_roles (user_id, role, status)
VALUES ('04523185-5c40-4b3c-ae9d-762b972c433a', 'admin', 'approved')
ON CONFLICT (user_id, role) DO UPDATE SET status = 'approved';

-- Create function to check admin status
CREATE OR REPLACE FUNCTION public.get_admin_status(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT status::text
  FROM public.user_roles
  WHERE user_id = _user_id
    AND role = 'admin'
  LIMIT 1
$$;

-- Update is_admin to also check approved status
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
      AND status = 'approved'
  )
$$;

-- Update has_role to also check approved status
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND status = 'approved'
  )
$$;
