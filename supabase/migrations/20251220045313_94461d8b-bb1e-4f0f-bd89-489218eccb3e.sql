-- Add materials column to course_lessons for storing drive links and file materials
ALTER TABLE public.course_lessons 
ADD COLUMN IF NOT EXISTS materials JSONB DEFAULT '[]'::jsonb;

-- Add comment to describe the column
COMMENT ON COLUMN public.course_lessons.materials IS 'Array of material objects: [{type: "drive", name: "PDF Material", url: "https://drive.google.com/..."}]';