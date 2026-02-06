-- Create enum for roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create enum for award types
CREATE TYPE public.award_type AS ENUM ('excellent', 'very_good', 'good', 'average', 'poor');

-- Create enum for booking status
CREATE TYPE public.booking_status AS ENUM ('pending', 'done');

-- User roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Profiles table for user information
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT,
    email TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Interviews table
CREATE TABLE public.interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    interview_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration INTEGER NOT NULL DEFAULT 20,
    break_duration INTEGER NOT NULL DEFAULT 5,
    panels INTEGER NOT NULL DEFAULT 4,
    total_slots INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Slots table (individual panel seats like 1A, 1B, etc.)
CREATE TABLE public.slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID REFERENCES public.interviews(id) ON DELETE CASCADE NOT NULL,
    group_number INTEGER NOT NULL,
    panel CHAR(1) NOT NULL,
    time_slot TEXT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_booked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (interview_id, group_number, panel)
);

-- Bookings table
CREATE TABLE public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID REFERENCES public.interviews(id) ON DELETE CASCADE NOT NULL,
    slot_id UUID REFERENCES public.slots(id) ON DELETE SET NULL,
    student_name TEXT NOT NULL,
    student_email TEXT NOT NULL,
    student_phone TEXT NOT NULL,
    panel CHAR(1),
    group_number INTEGER,
    is_walkin BOOLEAN NOT NULL DEFAULT false,
    status booking_status NOT NULL DEFAULT 'pending',
    booking_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Evaluations table
CREATE TABLE public.evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL UNIQUE,
    award award_type NOT NULL,
    communication_skills INTEGER NOT NULL CHECK (communication_skills >= 0 AND communication_skills <= 5),
    technical_knowledge INTEGER NOT NULL CHECK (technical_knowledge >= 0 AND technical_knowledge <= 5),
    problem_solving INTEGER NOT NULL CHECK (problem_solving >= 0 AND problem_solving <= 5),
    attitude_behavior INTEGER NOT NULL CHECK (attitude_behavior >= 0 AND attitude_behavior <= 5),
    confidence_body_language INTEGER NOT NULL CHECK (confidence_body_language >= 0 AND confidence_body_language <= 5),
    total_score INTEGER NOT NULL GENERATED ALWAYS AS (communication_skills + technical_knowledge + problem_solving + attitude_behavior + confidence_body_language) STORED,
    evaluated_by UUID REFERENCES auth.users(id),
    evaluated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Certifications table
CREATE TABLE public.certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL UNIQUE,
    certificate_url TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    is_sent BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;

-- Security definer function to check admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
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
  )
$$;

-- Security definer function to check any role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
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
  )
$$;

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.is_admin());

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_admin());

-- RLS Policies for interviews
CREATE POLICY "Anyone can view active interviews"
ON public.interviews FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can manage interviews"
ON public.interviews FOR ALL
TO authenticated
USING (public.is_admin());

-- RLS Policies for slots
CREATE POLICY "Anyone can view slots"
ON public.slots FOR SELECT
USING (true);

CREATE POLICY "Admins can manage slots"
ON public.slots FOR ALL
TO authenticated
USING (public.is_admin());

-- RLS Policies for bookings
CREATE POLICY "Anyone can view bookings"
ON public.bookings FOR SELECT
USING (true);

CREATE POLICY "Anyone can create bookings"
ON public.bookings FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins can manage bookings"
ON public.bookings FOR ALL
TO authenticated
USING (public.is_admin());

-- RLS Policies for evaluations
CREATE POLICY "Admins can manage evaluations"
ON public.evaluations FOR ALL
TO authenticated
USING (public.is_admin());

CREATE POLICY "Anyone can view evaluations"
ON public.evaluations FOR SELECT
USING (true);

-- RLS Policies for certifications
CREATE POLICY "Admins can manage certifications"
ON public.certifications FOR ALL
TO authenticated
USING (public.is_admin());

CREATE POLICY "Anyone can view certifications"
ON public.certifications FOR SELECT
USING (true);

-- Trigger to update slot booking status
CREATE OR REPLACE FUNCTION public.update_slot_booking_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.slot_id IS NOT NULL THEN
    UPDATE public.slots SET is_booked = true WHERE id = NEW.slot_id;
  ELSIF TG_OP = 'DELETE' AND OLD.slot_id IS NOT NULL THEN
    UPDATE public.slots SET is_booked = false WHERE id = OLD.slot_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER on_booking_change
AFTER INSERT OR DELETE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.update_slot_booking_status();

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_interviews_updated_at
BEFORE UPDATE ON public.interviews
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for live monitoring
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.slots;