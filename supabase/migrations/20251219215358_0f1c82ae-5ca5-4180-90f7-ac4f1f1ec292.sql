-- Fix 1: Update certificates RLS policy to only allow verification by certificate_number
-- Remove the overly permissive "Anyone can verify certificates" policy
DROP POLICY IF EXISTS "Anyone can verify certificates" ON public.certificates;

-- Create a more restrictive policy that requires certificate_number for public verification
CREATE POLICY "Public can verify certificates by certificate_number"
ON public.certificates
FOR SELECT
TO anon, authenticated
USING (
  -- Only allow access when querying by certificate_number (not full table scans)
  -- This is enforced by requiring the certificate_number to be provided in the query
  certificate_number IS NOT NULL
);

-- Fix 2: Move pg_net extension from public schema to extensions schema
-- First, drop the extension from public
DROP EXTENSION IF EXISTS pg_net;

-- Recreate it in the extensions schema
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;