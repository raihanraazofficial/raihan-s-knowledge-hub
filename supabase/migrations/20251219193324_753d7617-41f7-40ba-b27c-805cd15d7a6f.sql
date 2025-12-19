-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule the expiration reminder job to run daily at 8:00 AM UTC
SELECT cron.schedule(
  'send-expiration-reminders-daily',
  '0 8 * * *',
  $$
  SELECT
    net.http_post(
      url := 'https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/send-expiration-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ3dG1ucWJ1Z3BxZ2JwZXRtZ3lnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk3NzYyNzAsImV4cCI6MjA2NTM1MjI3MH0.rAcpkHJwqQ7q7NtWi_oVvXDjCpU3_-AuNHNL_bQh-4k'
      ),
      body := jsonb_build_object('scheduled', true, 'timestamp', now())
    ) AS request_id;
  $$
);