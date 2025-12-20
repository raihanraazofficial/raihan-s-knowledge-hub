-- Add signature fields to courses table for certificate signatures
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS founder_signature_url text,
ADD COLUMN IF NOT EXISTS teacher_signature_url text;

-- Add comment for clarity
COMMENT ON COLUMN public.courses.founder_signature_url IS 'Signature image URL for founder (Raihan Uddin)';
COMMENT ON COLUMN public.courses.teacher_signature_url IS 'Signature image URL for course teacher';