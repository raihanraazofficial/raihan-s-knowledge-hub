-- Create a public view for course curriculum (lesson metadata only, no content)
CREATE OR REPLACE VIEW public.course_curriculum AS
SELECT 
  id,
  course_id,
  title,
  description,
  duration_minutes,
  order_index,
  is_free,
  lesson_type,
  parent_id,
  quiz_passing_score
FROM public.course_lessons;

-- Grant read access to everyone for the curriculum view
GRANT SELECT ON public.course_curriculum TO anon, authenticated;

COMMENT ON VIEW public.course_curriculum IS 'Public view of course lessons for curriculum display - excludes content and video URLs';