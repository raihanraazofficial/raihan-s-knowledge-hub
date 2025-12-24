-- Add font columns to certificate_templates
ALTER TABLE public.certificate_templates 
ADD COLUMN IF NOT EXISTS header_font text DEFAULT 'Cinzel',
ADD COLUMN IF NOT EXISTS body_font text DEFAULT 'Cormorant Garamond',
ADD COLUMN IF NOT EXISTS layout_orientation text DEFAULT 'horizontal';