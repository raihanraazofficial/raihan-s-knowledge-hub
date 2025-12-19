-- Drop and recreate views with SECURITY INVOKER (default is INVOKER in Postgres 15+)
DROP VIEW IF EXISTS public.quiz_analytics;
DROP VIEW IF EXISTS public.question_analytics;

-- Recreate quiz_analytics view with explicit SECURITY INVOKER
CREATE VIEW public.quiz_analytics 
WITH (security_invoker = on) AS
SELECT 
  qa.lesson_id,
  cl.title as lesson_title,
  cl.course_id,
  c.title as course_title,
  COUNT(DISTINCT qa.user_id) as total_students,
  COUNT(*) as total_attempts,
  ROUND(AVG(qa.score)::numeric, 1) as avg_score,
  ROUND((COUNT(*) FILTER (WHERE qa.passed) * 100.0 / NULLIF(COUNT(*), 0))::numeric, 1) as pass_rate,
  MAX(qa.completed_at) as last_attempt_at
FROM quiz_attempts qa
JOIN course_lessons cl ON qa.lesson_id = cl.id
JOIN courses c ON cl.course_id = c.id
GROUP BY qa.lesson_id, cl.title, cl.course_id, c.title;

-- Recreate question_analytics view with explicit SECURITY INVOKER
CREATE VIEW public.question_analytics 
WITH (security_invoker = on) AS
SELECT 
  qq.id as question_id,
  qq.lesson_id,
  qq.question,
  qq.question_type,
  qq.correct_answer,
  COUNT(DISTINCT (qa.answers->>'questionId')) as total_responses,
  ROUND(
    (COUNT(*) FILTER (WHERE (qa.answers->>'correct')::boolean = true) * 100.0 / 
     NULLIF(COUNT(*), 0))::numeric, 1
  ) as correct_rate
FROM quiz_questions qq
LEFT JOIN quiz_attempts qa ON qa.lesson_id = qq.lesson_id
GROUP BY qq.id, qq.lesson_id, qq.question, qq.question_type, qq.correct_answer;