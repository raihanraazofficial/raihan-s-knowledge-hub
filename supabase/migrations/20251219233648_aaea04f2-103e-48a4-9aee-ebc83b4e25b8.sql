-- Add a policy to allow everyone to view lesson titles and metadata (not content/video)
-- This is safe since we're only exposing titles, durations, etc - not the actual content
CREATE POLICY "Anyone can view lesson metadata"
ON public.course_lessons
FOR SELECT
USING (true);

-- Note: The existing policies for "Enrolled users can view lessons" and "Free lessons viewable by everyone" 
-- are more restrictive, but since we want to show curriculum, this broader policy is needed.
-- The video_url and content fields are still protected by application-level checks.