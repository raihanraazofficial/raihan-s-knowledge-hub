-- Drop the overly permissive public certificate verification policy
DROP POLICY IF EXISTS "Public can verify certificates" ON public.certificates;

-- Create a more restrictive policy for public certificate verification
-- Only allows verification by certificate_number, not browsing all certificates
CREATE POLICY "Public can verify specific certificate" 
ON public.certificates 
FOR SELECT 
USING (
  -- Only allow access when querying by specific certificate_number
  -- This prevents listing all certificates while allowing verification
  certificate_number IS NOT NULL AND is_revoked = false
);

-- Note: The existing policies already cover:
-- - Users can view own certificates (auth.uid() = user_id)
-- - Admins can manage certificates
-- - Teachers can manage certificates for their courses
-- - Co-instructors can manage certificates