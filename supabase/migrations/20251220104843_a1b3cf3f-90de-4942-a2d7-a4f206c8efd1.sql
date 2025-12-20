-- Create admin 2FA sessions table for 12-hour grace period
CREATE TABLE public.admin_2fa_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_token TEXT NOT NULL UNIQUE,
  device_fingerprint TEXT NOT NULL,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '12 hours'),
  is_valid BOOLEAN DEFAULT true
);

-- Enable RLS
ALTER TABLE public.admin_2fa_sessions ENABLE ROW LEVEL SECURITY;

-- Create index for faster lookups
CREATE INDEX idx_admin_2fa_sessions_user_device ON public.admin_2fa_sessions(user_id, device_fingerprint);
CREATE INDEX idx_admin_2fa_sessions_token ON public.admin_2fa_sessions(session_token);
CREATE INDEX idx_admin_2fa_sessions_expires ON public.admin_2fa_sessions(expires_at);

-- RLS policies - only service role can manage these
CREATE POLICY "Service role manages admin 2fa sessions" 
ON public.admin_2fa_sessions 
FOR ALL 
USING (false)
WITH CHECK (false);

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION public.cleanup_expired_2fa_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.admin_2fa_sessions
  WHERE expires_at < now() OR is_valid = false;
END;
$$;