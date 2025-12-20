-- Create login_logs table for security tracking
CREATE TABLE IF NOT EXISTS public.login_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ip_address text,
  user_agent text,
  device_type text,
  browser text,
  login_status text NOT NULL DEFAULT 'success',
  failure_reason text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_login_logs_user_id ON public.login_logs(user_id);
CREATE INDEX idx_login_logs_created_at ON public.login_logs(created_at DESC);

-- Enable RLS
ALTER TABLE public.login_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own login logs" ON public.login_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all login logs" ON public.login_logs
  FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Allow inserts from authenticated users (for their own records)
CREATE POLICY "Users can insert their own login logs" ON public.login_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Function to clean up old login logs (keep last 90 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_login_logs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.login_logs
  WHERE created_at < now() - interval '90 days';
END;
$$;