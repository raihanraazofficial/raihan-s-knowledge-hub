-- Create table for pending 2FA authentication tokens
CREATE TABLE IF NOT EXISTS public.pending_2fa_auth (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token_hash text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '5 minutes'),
  ip_address text,
  used boolean DEFAULT false
);

-- Enable RLS
ALTER TABLE public.pending_2fa_auth ENABLE ROW LEVEL SECURITY;

-- Only the service role can manage these tokens (via edge functions)
CREATE POLICY "Service role only"
ON public.pending_2fa_auth
FOR ALL
USING (false)
WITH CHECK (false);

-- Create index for cleanup
CREATE INDEX idx_pending_2fa_auth_expires ON public.pending_2fa_auth(expires_at);
CREATE INDEX idx_pending_2fa_auth_token ON public.pending_2fa_auth(token_hash);

-- Add IP address and user tracking to rate limits table if not exists
ALTER TABLE public.verification_rate_limits 
ADD COLUMN IF NOT EXISTS user_id uuid,
ADD COLUMN IF NOT EXISTS action_type text DEFAULT 'admin_login';

-- Create cleanup function for expired tokens
CREATE OR REPLACE FUNCTION public.cleanup_expired_2fa_tokens()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.pending_2fa_auth
  WHERE expires_at < now() OR used = true;
END;
$$;