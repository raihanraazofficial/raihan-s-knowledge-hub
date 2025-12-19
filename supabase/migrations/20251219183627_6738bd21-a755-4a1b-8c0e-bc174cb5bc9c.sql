-- Add question_type column to quiz_questions
ALTER TABLE public.quiz_questions 
ADD COLUMN IF NOT EXISTS question_type text NOT NULL DEFAULT 'multiple_choice';

-- Add correct_answers column for multiple-select (stores array of correct answer indices)
ALTER TABLE public.quiz_questions 
ADD COLUMN IF NOT EXISTS correct_answers integer[];

-- Add fill_blank_answer column for fill-in-the-blank questions
ALTER TABLE public.quiz_questions 
ADD COLUMN IF NOT EXISTS fill_blank_answer text;

-- Add case_sensitive column for fill-in-the-blank questions
ALTER TABLE public.quiz_questions 
ADD COLUMN IF NOT EXISTS case_sensitive boolean DEFAULT false;

-- Create quiz_analytics view for performance tracking
CREATE OR REPLACE VIEW public.quiz_analytics AS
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

-- Create question_analytics view for tracking wrong answers
CREATE OR REPLACE VIEW public.question_analytics AS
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