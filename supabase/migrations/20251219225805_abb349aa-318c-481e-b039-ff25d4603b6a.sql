-- Create security definer functions to break RLS recursion

-- Function to check if user is a co-instructor with specific permission level
CREATE OR REPLACE FUNCTION public.is_course_co_instructor(
  _course_id uuid,
  _user_id uuid,
  _permission_levels text[] DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_id = _course_id
      AND user_id = _user_id
      AND (_permission_levels IS NULL OR permission_level = ANY(_permission_levels))
  )
$$;

-- Function to check if user is the primary teacher of a course
CREATE OR REPLACE FUNCTION public.is_course_primary_teacher(_course_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.courses
    WHERE id = _course_id AND teacher_id = _user_id
  )
$$;

-- Drop problematic policies on courses table
DROP POLICY IF EXISTS "Co-instructors can update their courses" ON public.courses;
DROP POLICY IF EXISTS "Co-instructors can view their courses" ON public.courses;

-- Recreate policies using security definer functions
CREATE POLICY "Co-instructors can view their courses" 
ON public.courses 
FOR SELECT 
USING (
  public.is_course_co_instructor(id, auth.uid(), NULL)
);

CREATE POLICY "Co-instructors can update their courses" 
ON public.courses 
FOR UPDATE 
USING (
  public.is_course_co_instructor(id, auth.uid(), ARRAY['full_access'])
);

-- Drop and recreate policies on course_lessons that might cause issues
DROP POLICY IF EXISTS "Co-instructors can manage lessons" ON public.course_lessons;
CREATE POLICY "Co-instructors can manage lessons" 
ON public.course_lessons 
FOR ALL 
USING (
  public.is_course_co_instructor(course_id, auth.uid(), ARRAY['can_edit', 'full_access'])
)
WITH CHECK (
  public.is_course_co_instructor(course_id, auth.uid(), ARRAY['can_edit', 'full_access'])
);

-- Drop and recreate policies on certificates that might cause issues
DROP POLICY IF EXISTS "Co-instructors can manage certificates" ON public.certificates;
CREATE POLICY "Co-instructors can manage certificates" 
ON public.certificates 
FOR ALL 
USING (
  public.is_course_co_instructor(course_id, auth.uid(), ARRAY['full_access'])
)
WITH CHECK (
  public.is_course_co_instructor(course_id, auth.uid(), ARRAY['full_access'])
);

-- Drop and recreate enrollments policy
DROP POLICY IF EXISTS "Co-instructors can view enrollments" ON public.enrollments;
CREATE POLICY "Co-instructors can view enrollments" 
ON public.enrollments 
FOR SELECT 
USING (
  public.is_course_co_instructor(course_id, auth.uid(), NULL)
);