-- Create course_teachers junction table for multiple teachers per course
CREATE TABLE public.course_teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'co_instructor',
  added_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(course_id, user_id)
);

-- Enable RLS
ALTER TABLE public.course_teachers ENABLE ROW LEVEL SECURITY;

-- Anyone can view course teachers
CREATE POLICY "Course teachers are viewable by everyone"
ON public.course_teachers
FOR SELECT
USING (true);

-- Admins can manage all course teachers
CREATE POLICY "Admins can manage course teachers"
ON public.course_teachers
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Primary teachers can manage co-instructors for their courses
CREATE POLICY "Primary teachers can manage co-instructors"
ON public.course_teachers
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.courses
    WHERE courses.id = course_teachers.course_id
    AND courses.teacher_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.courses
    WHERE courses.id = course_teachers.course_id
    AND courses.teacher_id = auth.uid()
  )
);

-- Update existing policies to include co-instructors
-- Co-instructors can view their assigned courses
CREATE POLICY "Co-instructors can view their courses"
ON public.courses
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = courses.id
    AND course_teachers.user_id = auth.uid()
  )
);

-- Co-instructors can update their assigned courses
CREATE POLICY "Co-instructors can update their courses"
ON public.courses
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = courses.id
    AND course_teachers.user_id = auth.uid()
  )
);

-- Co-instructors can manage lessons in their courses
CREATE POLICY "Co-instructors can manage lessons"
ON public.course_lessons
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = course_lessons.course_id
    AND course_teachers.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = course_lessons.course_id
    AND course_teachers.user_id = auth.uid()
  )
);

-- Co-instructors can view enrollments for their courses
CREATE POLICY "Co-instructors can view enrollments"
ON public.enrollments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = enrollments.course_id
    AND course_teachers.user_id = auth.uid()
  )
);

-- Co-instructors can manage certificates for their courses
CREATE POLICY "Co-instructors can manage certificates"
ON public.certificates
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = certificates.course_id
    AND course_teachers.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.course_teachers
    WHERE course_teachers.course_id = certificates.course_id
    AND course_teachers.user_id = auth.uid()
  )
);