-- Rate limiting table for brute force prevention
CREATE TABLE IF NOT EXISTS public.verification_rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type text DEFAULT 'login',
  attempts integer DEFAULT 1,
  window_start timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now()
);

-- Index for quick lookups
CREATE INDEX idx_rate_limits_ip_window ON public.verification_rate_limits(ip_address, window_start);
CREATE INDEX idx_rate_limits_user_window ON public.verification_rate_limits(user_id, window_start);

-- Enable RLS
ALTER TABLE public.verification_rate_limits ENABLE ROW LEVEL SECURITY;

-- Allow the service role to manage rate limits
CREATE POLICY "Service role can manage rate limits" 
ON public.verification_rate_limits 
FOR ALL 
USING (true);

-- Cleanup old rate limits function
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

-- 2FA settings table for users
CREATE TABLE IF NOT EXISTS public.user_2fa (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  totp_secret text,
  is_enabled boolean DEFAULT false,
  backup_codes text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_2fa ENABLE ROW LEVEL SECURITY;

-- Users can view their own 2FA settings
CREATE POLICY "Users can view their own 2FA settings" 
ON public.user_2fa 
FOR SELECT 
USING (auth.uid() = user_id);

-- Users can update their own 2FA settings
CREATE POLICY "Users can update their own 2FA settings" 
ON public.user_2fa 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Users can insert their own 2FA settings
CREATE POLICY "Users can insert their own 2FA settings" 
ON public.user_2fa 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Admin can view all 2FA settings
CREATE POLICY "Admin can view all 2FA settings" 
ON public.user_2fa 
FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

-- Pending 2FA verification for admin login
CREATE TABLE IF NOT EXISTS public.pending_2fa_auth (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  token_hash text NOT NULL,
  expires_at timestamp with time zone DEFAULT now() + interval '5 minutes',
  used boolean DEFAULT false,
  ip_address text,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.pending_2fa_auth ENABLE ROW LEVEL SECURITY;

-- Service role can manage pending auth
CREATE POLICY "Service role can manage pending auth" 
ON public.pending_2fa_auth 
FOR ALL 
USING (true);

-- Cleanup expired 2FA tokens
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

-- Enable realtime for enrollments to track student count
ALTER TABLE public.enrollments REPLICA IDENTITY FULL;

-- Add enrollments to realtime publication if not already added
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'enrollments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE enrollments;
  END IF;
END $$;