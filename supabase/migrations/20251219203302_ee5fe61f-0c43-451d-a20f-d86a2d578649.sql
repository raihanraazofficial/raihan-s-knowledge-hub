-- Add revoked status to certificates
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS is_revoked BOOLEAN DEFAULT false;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS revoke_reason TEXT;