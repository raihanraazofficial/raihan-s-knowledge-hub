-- Add permission level column to course_teachers
ALTER TABLE public.course_teachers 
ADD COLUMN IF NOT EXISTS permission_level text NOT NULL DEFAULT 'view_only';

-- Add check constraint for valid permission levels
ALTER TABLE public.course_teachers
ADD CONSTRAINT course_teachers_permission_level_check 
CHECK (permission_level IN ('view_only', 'can_edit', 'full_access'));

-- Update existing RLS policies to respect permission levels
-- Drop existing co-instructor policies that need updating
DROP POLICY IF EXISTS "Co-instructors can manage lessons" ON public.course_lessons;
DROP POLICY IF EXISTS "Co-instructors can update their courses" ON public.courses;
DROP POLICY IF EXISTS "Co-instructors can manage certificates" ON public.certificates;

-- Recreate with permission level checks
-- view_only: can only view
-- can_edit: can edit lessons
-- full_access: can edit everything including certificates

-- Co-instructors with can_edit or full_access can manage lessons
CREATE POLICY "Co-instructors can manage lessons"
ON public.course_lessons
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers ct
    WHERE ct.course_id = course_lessons.course_id 
    AND ct.user_id = auth.uid()
    AND ct.permission_level IN ('can_edit', 'full_access')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.course_teachers ct
    WHERE ct.course_id = course_lessons.course_id 
    AND ct.user_id = auth.uid()
    AND ct.permission_level IN ('can_edit', 'full_access')
  )
);

-- Co-instructors with full_access can update courses
CREATE POLICY "Co-instructors can update their courses"
ON public.courses
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers ct
    WHERE ct.course_id = courses.id 
    AND ct.user_id = auth.uid()
    AND ct.permission_level = 'full_access'
  )
);

-- Co-instructors with full_access can manage certificates
CREATE POLICY "Co-instructors can manage certificates"
ON public.certificates
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers ct
    WHERE ct.course_id = certificates.course_id 
    AND ct.user_id = auth.uid()
    AND ct.permission_level = 'full_access'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.course_teachers ct
    WHERE ct.course_id = certificates.course_id 
    AND ct.user_id = auth.uid()
    AND ct.permission_level = 'full_access'
  )
);