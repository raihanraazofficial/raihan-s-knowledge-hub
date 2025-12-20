-- Create table for storing hourly snapshots of platform data
CREATE TABLE public.jarvis_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  snapshot_data JSONB NOT NULL,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Create table for tracking changes detected between snapshots
CREATE TABLE public.jarvis_change_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  change_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  entity_name TEXT,
  old_value JSONB,
  new_value JSONB,
  change_summary TEXT NOT NULL,
  impact_score INTEGER DEFAULT 0
);

-- Enable RLS
ALTER TABLE public.jarvis_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jarvis_change_logs ENABLE ROW LEVEL SECURITY;

-- Admins can manage snapshots
CREATE POLICY "Admins can manage jarvis snapshots"
ON public.jarvis_snapshots
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can manage change logs
CREATE POLICY "Admins can manage jarvis change logs"
ON public.jarvis_change_logs
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Service role can insert (for edge functions)
CREATE POLICY "Service role can insert snapshots"
ON public.jarvis_snapshots
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Service role can insert change logs"
ON public.jarvis_change_logs
FOR INSERT
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_jarvis_snapshots_created_at ON public.jarvis_snapshots(created_at DESC);
CREATE INDEX idx_jarvis_change_logs_created_at ON public.jarvis_change_logs(created_at DESC);
CREATE INDEX idx_jarvis_change_logs_entity_type ON public.jarvis_change_logs(entity_type);