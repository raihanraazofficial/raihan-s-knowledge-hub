-- Drop and recreate the view with SECURITY INVOKER (default, but explicit)
DROP VIEW IF EXISTS public.course_curriculum;

CREATE VIEW public.course_curriculum 
WITH (security_invoker = true)
AS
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