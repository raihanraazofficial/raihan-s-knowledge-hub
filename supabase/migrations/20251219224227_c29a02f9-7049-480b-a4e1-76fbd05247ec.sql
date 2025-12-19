-- Drop the misleading RLS policy that exposes all data
DROP POLICY IF EXISTS "Profiles viewable by everyone except email" ON public.profiles;

-- Create a view for public profile data that excludes email
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, full_name, avatar_url, bio, created_at, updated_at
FROM public.profiles;

-- Grant access to the view
GRANT SELECT ON public.public_profiles TO authenticated, anon;

-- Create a proper policy: users can only see their own full profile (including email)
CREATE POLICY "Users can view their own full profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Create a policy for admins to view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));