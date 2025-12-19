-- Allow teachers to create and manage their own courses
CREATE POLICY "Teachers can create their own courses"
ON public.courses
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'teacher'::app_role) AND teacher_id = auth.uid()
);

CREATE POLICY "Teachers can update their own courses"
ON public.courses
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role) AND teacher_id = auth.uid()
);

CREATE POLICY "Teachers can delete their own courses"
ON public.courses
FOR DELETE
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role) AND teacher_id = auth.uid()
);

-- Allow teachers to manage lessons in their courses
CREATE POLICY "Teachers can manage lessons in their courses"
ON public.course_lessons
FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role) 
  AND EXISTS (
    SELECT 1 FROM public.courses 
    WHERE courses.id = course_lessons.course_id 
    AND courses.teacher_id = auth.uid()
  )
)
WITH CHECK (
  has_role(auth.uid(), 'teacher'::app_role) 
  AND EXISTS (
    SELECT 1 FROM public.courses 
    WHERE courses.id = course_lessons.course_id 
    AND courses.teacher_id = auth.uid()
  )
);

-- Allow teachers to manage certificates for their courses
CREATE POLICY "Teachers can manage certificates for their courses"
ON public.certificates
FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.courses
    WHERE courses.id = certificates.course_id
    AND courses.teacher_id = auth.uid()
  )
)
WITH CHECK (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.courses
    WHERE courses.id = certificates.course_id
    AND courses.teacher_id = auth.uid()
  )
);

-- Allow teachers to view enrollments for their courses
CREATE POLICY "Teachers can view enrollments for their courses"
ON public.enrollments
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.courses
    WHERE courses.id = enrollments.course_id
    AND courses.teacher_id = auth.uid()
  )
);

-- Allow teachers to update enrollments for their courses (grant/revoke access)
CREATE POLICY "Teachers can update enrollments for their courses"
ON public.enrollments
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.courses
    WHERE courses.id = enrollments.course_id
    AND courses.teacher_id = auth.uid()
  )
);

-- Allow teachers to manage quiz questions for their course lessons
CREATE POLICY "Teachers can manage quiz questions for their courses"
ON public.quiz_questions
FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.course_lessons cl
    JOIN public.courses c ON c.id = cl.course_id
    WHERE cl.id = quiz_questions.lesson_id
    AND c.teacher_id = auth.uid()
  )
)
WITH CHECK (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.course_lessons cl
    JOIN public.courses c ON c.id = cl.course_id
    WHERE cl.id = quiz_questions.lesson_id
    AND c.teacher_id = auth.uid()
  )
);

-- Allow teachers to view quiz attempts for their course lessons
CREATE POLICY "Teachers can view quiz attempts for their courses"
ON public.quiz_attempts
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.course_lessons cl
    JOIN public.courses c ON c.id = cl.course_id
    WHERE cl.id = quiz_attempts.lesson_id
    AND c.teacher_id = auth.uid()
  )
);