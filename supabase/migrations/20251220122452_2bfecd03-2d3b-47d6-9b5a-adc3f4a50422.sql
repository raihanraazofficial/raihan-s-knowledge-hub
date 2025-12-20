-- Update the enforce_single_session_for_student function to allow 2 devices
CREATE OR REPLACE FUNCTION public.enforce_single_session_for_student()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  active_session_count INTEGER;
  oldest_session_id UUID;
BEGIN
  -- Check if user has student role
  IF EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = NEW.user_id AND role = 'student'
  ) THEN
    -- Count active sessions for this user (excluding the new one)
    SELECT COUNT(*) INTO active_session_count
    FROM public.student_sessions 
    WHERE user_id = NEW.user_id 
      AND id != NEW.id 
      AND is_active = true;
    
    -- If user already has 2 or more active sessions, deactivate the oldest one
    IF active_session_count >= 2 THEN
      -- Find the oldest active session
      SELECT id INTO oldest_session_id
      FROM public.student_sessions
      WHERE user_id = NEW.user_id 
        AND id != NEW.id 
        AND is_active = true
      ORDER BY created_at ASC
      LIMIT 1;
      
      -- Deactivate the oldest session
      UPDATE public.student_sessions 
      SET is_active = false 
      WHERE id = oldest_session_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- Add location column to student_sessions if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name = 'student_sessions' 
                 AND column_name = 'location') THEN
    ALTER TABLE public.student_sessions ADD COLUMN location text;
  END IF;
END $$;