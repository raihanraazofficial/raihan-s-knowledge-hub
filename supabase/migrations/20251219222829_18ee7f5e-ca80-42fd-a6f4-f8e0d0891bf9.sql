-- Add section/subsection support to course_lessons
-- parent_id allows lessons to be nested under section headers
-- lesson_type distinguishes between section headers and actual content

ALTER TABLE public.course_lessons 
ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.course_lessons(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS lesson_type text NOT NULL DEFAULT 'lesson';

-- Add comment for clarity
COMMENT ON COLUMN public.course_lessons.parent_id IS 'If set, this lesson is a sub-lesson under the parent section';
COMMENT ON COLUMN public.course_lessons.lesson_type IS 'Type: section (header only), lesson (content/video), or quiz (quiz only)';

-- Create index for faster parent lookups
CREATE INDEX IF NOT EXISTS idx_course_lessons_parent_id ON public.course_lessons(parent_id);

-- Update RLS policies to ensure sub-lessons inherit parent access
-- (existing policies already handle this through course_id)