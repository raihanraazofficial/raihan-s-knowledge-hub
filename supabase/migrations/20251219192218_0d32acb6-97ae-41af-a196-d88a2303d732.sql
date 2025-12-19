-- Add access_duration_months to courses table
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS access_duration_months INTEGER DEFAULT 12;

-- Add payment tracking fields to enrollments
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS payment_type TEXT DEFAULT 'full';
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS amount_paid NUMERIC DEFAULT 0;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS total_amount NUMERIC DEFAULT 0;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS access_expires_at TIMESTAMP WITH TIME ZONE;

-- Update comment for payment_status: 'pending', 'partial', 'full', 'refunded'
-- Update comment for payment_type: 'full', 'partial', 'free'

-- Create index for access expiry queries
CREATE INDEX IF NOT EXISTS idx_enrollments_access_expires_at ON public.enrollments(access_expires_at);

-- Create a view for comprehensive student course analytics
CREATE OR REPLACE VIEW public.student_course_analytics
WITH (security_invoker = true) AS
SELECT 
  e.id as enrollment_id,
  e.user_id,
  e.course_id,
  e.status as enrollment_status,
  e.payment_status,
  e.payment_type,
  e.amount_paid,
  e.total_amount,
  e.enrolled_at,
  e.completed_at,
  e.access_expires_at,
  p.full_name as student_name,
  p.email as student_email,
  c.title as course_title,
  c.price as course_price,
  c.access_duration_months,
  COALESCE(lp.lessons_completed, 0) as lessons_completed,
  COALESCE(tl.total_lessons, 0) as total_lessons,
  CASE 
    WHEN COALESCE(tl.total_lessons, 0) > 0 
    THEN ROUND((COALESCE(lp.lessons_completed, 0)::numeric / tl.total_lessons::numeric) * 100, 1)
    ELSE 0 
  END as progress_percent,
  COALESCE(qa.quiz_attempts_count, 0) as quiz_attempts,
  COALESCE(qa.quizzes_passed, 0) as quizzes_passed,
  COALESCE(qa.avg_quiz_score, 0) as avg_quiz_score,
  cert.certificate_number,
  cert.issued_at as certificate_issued_at
FROM public.enrollments e
JOIN public.profiles p ON p.id = e.user_id
JOIN public.courses c ON c.id = e.course_id
LEFT JOIN (
  SELECT 
    lp.user_id,
    cl.course_id,
    COUNT(CASE WHEN lp.completed THEN 1 END) as lessons_completed
  FROM public.lesson_progress lp
  JOIN public.course_lessons cl ON cl.id = lp.lesson_id
  GROUP BY lp.user_id, cl.course_id
) lp ON lp.user_id = e.user_id AND lp.course_id = e.course_id
LEFT JOIN (
  SELECT 
    course_id,
    COUNT(*) as total_lessons
  FROM public.course_lessons
  GROUP BY course_id
) tl ON tl.course_id = e.course_id
LEFT JOIN (
  SELECT 
    qa.user_id,
    cl.course_id,
    COUNT(*) as quiz_attempts_count,
    COUNT(CASE WHEN qa.passed THEN 1 END) as quizzes_passed,
    ROUND(AVG(qa.score), 1) as avg_quiz_score
  FROM public.quiz_attempts qa
  JOIN public.course_lessons cl ON cl.id = qa.lesson_id
  GROUP BY qa.user_id, cl.course_id
) qa ON qa.user_id = e.user_id AND qa.course_id = e.course_id
LEFT JOIN public.certificates cert ON cert.user_id = e.user_id AND cert.course_id = e.course_id
ORDER BY e.enrolled_at DESC;