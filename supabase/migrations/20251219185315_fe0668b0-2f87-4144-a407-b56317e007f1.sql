-- Create certificate templates table
CREATE TABLE public.certificate_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  primary_color TEXT NOT NULL DEFAULT '#d97706',
  secondary_color TEXT NOT NULL DEFAULT '#f59e0b',
  accent_color TEXT NOT NULL DEFAULT '#fef3c7',
  text_color TEXT NOT NULL DEFAULT '#1c1917',
  background_style TEXT NOT NULL DEFAULT 'gradient',
  border_style TEXT NOT NULL DEFAULT 'double',
  logo_url TEXT,
  signature_url TEXT,
  signature_name TEXT DEFAULT 'Course Director',
  signature_title TEXT DEFAULT 'Authorized Signature',
  second_signature_name TEXT,
  second_signature_title TEXT,
  footer_text TEXT,
  show_qr_code BOOLEAN NOT NULL DEFAULT true,
  show_duration BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add template_id to courses
ALTER TABLE public.courses ADD COLUMN certificate_template_id UUID REFERENCES public.certificate_templates(id);

-- Enable RLS
ALTER TABLE public.certificate_templates ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Templates viewable by everyone" 
ON public.certificate_templates 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage templates" 
ON public.certificate_templates 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default template
INSERT INTO public.certificate_templates (name, description, is_default) 
VALUES ('Classic Gold', 'Elegant gold and amber certificate design', true);

-- Trigger for updated_at
CREATE TRIGGER update_certificate_templates_updated_at
BEFORE UPDATE ON public.certificate_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();