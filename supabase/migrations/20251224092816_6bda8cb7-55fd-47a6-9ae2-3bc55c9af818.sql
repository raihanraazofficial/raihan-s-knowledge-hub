-- Add missing name_font column to certificate_templates
ALTER TABLE public.certificate_templates 
ADD COLUMN IF NOT EXISTS name_font text DEFAULT 'Cinzel';