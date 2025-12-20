-- Create student_sessions table for single-device login tracking
CREATE TABLE IF NOT EXISTS public.student_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_token text NOT NULL,
  device_info text,
  ip_address text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  last_active_at timestamp with time zone NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.student_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view own session" ON public.student_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own session" ON public.student_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own session" ON public.student_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own session" ON public.student_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Function to auto-assign student role when enrollment is approved
CREATE OR REPLACE FUNCTION public.assign_student_role_on_enrollment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only trigger when status changes to 'active'
  IF NEW.status = 'active' AND (OLD.status IS NULL OR OLD.status != 'active') THEN
    -- Check if user already has student role
    IF NOT EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = NEW.user_id AND role = 'student'
    ) THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.user_id, 'student');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger for enrollment status changes
DROP TRIGGER IF EXISTS on_enrollment_approved ON public.enrollments;
CREATE TRIGGER on_enrollment_approved
  AFTER INSERT OR UPDATE ON public.enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_student_role_on_enrollment();

-- Function to invalidate other sessions for student
CREATE OR REPLACE FUNCTION public.enforce_single_session_for_student()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user has student role
  IF EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = NEW.user_id AND role = 'student'
  ) THEN
    -- Deactivate all other sessions for this user
    UPDATE public.student_sessions 
    SET is_active = false 
    WHERE user_id = NEW.user_id AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger for session management
DROP TRIGGER IF EXISTS on_session_created ON public.student_sessions;
CREATE TRIGGER on_session_created
  AFTER INSERT ON public.student_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_session_for_student();