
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
  IF EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = NEW.user_id AND role = 'student'
  ) THEN
    SELECT COUNT(*) INTO active_session_count
    FROM public.student_sessions 
    WHERE user_id = NEW.user_id 
      AND id != NEW.id 
      AND is_active = true;
    
    IF active_session_count >= 5 THEN
      SELECT id INTO oldest_session_id
      FROM public.student_sessions
      WHERE user_id = NEW.user_id 
        AND id != NEW.id 
        AND is_active = true
      ORDER BY created_at ASC
      LIMIT 1;
      
      UPDATE public.student_sessions 
      SET is_active = false 
      WHERE id = oldest_session_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
