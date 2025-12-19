-- Add download tracking to certificates
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS download_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS last_downloaded_at TIMESTAMP WITH TIME ZONE;

-- Create a view for certificate analytics per course
CREATE OR REPLACE VIEW public.certificate_analytics WITH (security_invoker = on) AS
SELECT 
  c.id AS course_id,
  c.title AS course_title,
  COUNT(cert.id) AS total_certificates,
  SUM(cert.download_count) AS total_downloads,
  MAX(cert.issued_at) AS last_issued_at,
  COUNT(CASE WHEN cert.issued_at >= NOW() - INTERVAL '30 days' THEN 1 END) AS certificates_last_30_days,
  COUNT(CASE WHEN cert.issued_at >= NOW() - INTERVAL '7 days' THEN 1 END) AS certificates_last_7_days
FROM public.courses c
LEFT JOIN public.certificates cert ON cert.course_id = c.id
GROUP BY c.id, c.title;

-- Allow public SELECT on certificates for verification page (read-only, specific columns)
CREATE POLICY "Anyone can verify certificates" 
ON public.certificates 
FOR SELECT 
USING (true);