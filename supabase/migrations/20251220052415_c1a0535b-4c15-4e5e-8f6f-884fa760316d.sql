-- Add test material to Introduction lesson
UPDATE public.course_lessons 
SET materials = '[{"type": "drive", "name": "Course Slides", "url": "https://drive.google.com/file/d/test123"}, {"type": "pdf", "name": "Lecture Notes", "url": "https://example.com/notes.pdf"}]'::jsonb
WHERE id = '275e4d43-1fd4-497c-90c2-214ea12a5b93';