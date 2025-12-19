-- Allow anyone to view public profile fields (name, avatar, bio) from the profiles table
-- This enables the public_profiles view to work for displaying instructor info
CREATE POLICY "Anyone can view public profile fields"
ON public.profiles
FOR SELECT
USING (true);