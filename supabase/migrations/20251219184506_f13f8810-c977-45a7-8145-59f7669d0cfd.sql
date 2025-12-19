-- Add quiz time limit to course_lessons
ALTER TABLE public.course_lessons 
ADD COLUMN IF NOT EXISTS quiz_time_limit_minutes integer DEFAULT NULL;

-- Add quiz passing score to course_lessons
ALTER TABLE public.course_lessons 
ADD COLUMN IF NOT EXISTS quiz_passing_score integer DEFAULT 70;

-- Update certificates table to add more fields
ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS student_name text;

ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS course_title text;

ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS completion_date date DEFAULT CURRENT_DATE;