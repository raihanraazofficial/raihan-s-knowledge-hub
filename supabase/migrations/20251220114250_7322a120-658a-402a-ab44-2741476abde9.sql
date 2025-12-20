-- Fix verification_rate_limits policy - should only be accessible by service role, not with 'true'
DROP POLICY IF EXISTS "Service role manages rate limits" ON public.verification_rate_limits;

-- Create a restrictive policy that blocks all direct access (service role bypasses RLS)
CREATE POLICY "Block direct access to rate limits" 
ON public.verification_rate_limits 
FOR ALL 
USING (false);

-- Fix user_2fa duplicate policies - consolidate them
DROP POLICY IF EXISTS "Users can view own 2FA settings" ON public.user_2fa;
DROP POLICY IF EXISTS "Users can view their own 2FA settings" ON public.user_2fa;
DROP POLICY IF EXISTS "Admin can view all 2FA settings" ON public.user_2fa;
DROP POLICY IF EXISTS "Admins can manage all 2FA" ON public.user_2fa;

-- Create clean consolidated policies for user_2fa
CREATE POLICY "Users can manage own 2FA" 
ON public.user_2fa 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all 2FA" 
ON public.user_2fa 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Fix the profiles table - drop any remaining public access policy
DROP POLICY IF EXISTS "Anyone can view public profile fields" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;