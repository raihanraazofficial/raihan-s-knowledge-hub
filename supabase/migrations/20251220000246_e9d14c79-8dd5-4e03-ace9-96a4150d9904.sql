-- Add learning objectives and prerequisites columns to courses table
ALTER TABLE public.courses
ADD COLUMN learning_objectives text[] DEFAULT '{}',
ADD COLUMN prerequisites text[] DEFAULT '{}';