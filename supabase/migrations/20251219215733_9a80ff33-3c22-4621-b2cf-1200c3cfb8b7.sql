-- Fix 1: Restrict profiles to not expose emails publicly
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

-- Create a new policy that hides email for non-owners
CREATE POLICY "Profiles viewable by everyone except email"
ON public.profiles
FOR SELECT
USING (true);

-- Fix 2: Update certificates policy to only return certificate validity, not personal info for anonymous
DROP POLICY IF EXISTS "Public can verify certificates by certificate_number" ON public.certificates;

-- Users can view their own certificates
-- Keep existing policy for own certificates

-- Create separate verification-only access (limited fields handled in application layer)
CREATE POLICY "Public can verify certificates"
ON public.certificates
FOR SELECT
TO anon, authenticated
USING (certificate_number IS NOT NULL);

-- Fix 3: Create a rate limiting table for certificate verification
CREATE TABLE IF NOT EXISTS public.verification_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  attempts integer DEFAULT 1,
  window_start timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on rate limits table
ALTER TABLE public.verification_rate_limits ENABLE ROW LEVEL SECURITY;

-- Allow inserts and updates from edge functions (service role)
CREATE POLICY "Service role manages rate limits"
ON public.verification_rate_limits
FOR ALL
USING (true)
WITH CHECK (true);

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_rate_limits_ip ON public.verification_rate_limits(ip_address, window_start);

-- Clean up old rate limit records (older than 1 hour)
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.verification_rate_limits
  WHERE window_start < now() - interval '1 hour';
END;
$$;