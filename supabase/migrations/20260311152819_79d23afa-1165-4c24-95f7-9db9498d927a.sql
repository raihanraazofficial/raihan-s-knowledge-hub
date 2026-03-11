
-- Experiences table (shared by About & CV pages)
CREATE TABLE public.profile_experiences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  period TEXT NOT NULL,
  description TEXT,
  responsibilities TEXT[] DEFAULT '{}',
  is_current BOOLEAN DEFAULT false,
  order_index INTEGER DEFAULT 0,
  show_on_about BOOLEAN DEFAULT true,
  show_on_cv BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Education table (CV page)
CREATE TABLE public.profile_education (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  degree TEXT NOT NULL,
  institution TEXT NOT NULL,
  period TEXT NOT NULL,
  cgpa TEXT,
  description TEXT,
  is_current BOOLEAN DEFAULT false,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Awards table (shared by About & CV)
CREATE TABLE public.profile_awards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  description TEXT,
  year TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Skills table (shared by About & CV)
CREATE TABLE public.profile_skills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  proficiency_level INTEGER DEFAULT 80,
  order_index INTEGER DEFAULT 0,
  show_on_about BOOLEAN DEFAULT true,
  show_on_cv BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Certifications table (CV page)
CREATE TABLE public.profile_certifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  year TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Research Areas table (About page)
CREATE TABLE public.profile_research_areas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'zap',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Teaching table (CV page)
CREATE TABLE public.profile_teaching (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  program TEXT NOT NULL,
  tool TEXT,
  description TEXT,
  is_current BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Research Interests (About page - simple list)
CREATE TABLE public.profile_research_interests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profile_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_research_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_teaching ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_research_interests ENABLE ROW LEVEL SECURITY;

-- Public read access (these are public profile pages)
CREATE POLICY "Anyone can view experiences" ON public.profile_experiences FOR SELECT USING (true);
CREATE POLICY "Anyone can view education" ON public.profile_education FOR SELECT USING (true);
CREATE POLICY "Anyone can view awards" ON public.profile_awards FOR SELECT USING (true);
CREATE POLICY "Anyone can view skills" ON public.profile_skills FOR SELECT USING (true);
CREATE POLICY "Anyone can view certifications" ON public.profile_certifications FOR SELECT USING (true);
CREATE POLICY "Anyone can view research areas" ON public.profile_research_areas FOR SELECT USING (true);
CREATE POLICY "Anyone can view teaching" ON public.profile_teaching FOR SELECT USING (true);
CREATE POLICY "Anyone can view research interests" ON public.profile_research_interests FOR SELECT USING (true);

-- Admin management policies
CREATE POLICY "Admins manage experiences" ON public.profile_experiences FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage education" ON public.profile_education FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage awards" ON public.profile_awards FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage skills" ON public.profile_skills FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage certifications" ON public.profile_certifications FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage research areas" ON public.profile_research_areas FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage teaching" ON public.profile_teaching FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins manage research interests" ON public.profile_research_interests FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
