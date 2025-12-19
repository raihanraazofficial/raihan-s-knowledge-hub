-- Create courses table
CREATE TABLE public.courses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  featured_image TEXT,
  students_count INTEGER DEFAULT 0,
  duration_hours INTEGER DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  is_bestseller BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create digital_resources table
CREATE TABLE public.digital_resources (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  featured_image TEXT,
  reviews_count INTEGER DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  resource_type TEXT DEFAULT 'digital',
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_resources ENABLE ROW LEVEL SECURITY;

-- RLS Policies for courses
CREATE POLICY "Courses are viewable by everyone" 
ON public.courses FOR SELECT USING (true);

CREATE POLICY "Admins can manage courses" 
ON public.courses FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for digital_resources
CREATE POLICY "Digital resources are viewable by everyone" 
ON public.digital_resources FOR SELECT USING (true);

CREATE POLICY "Admins can manage digital resources" 
ON public.digital_resources FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_courses_updated_at
BEFORE UPDATE ON public.courses
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_digital_resources_updated_at
BEFORE UPDATE ON public.digital_resources
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Enable realtime for all relevant tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.courses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.digital_resources;
ALTER PUBLICATION supabase_realtime ADD TABLE public.projects;
ALTER PUBLICATION supabase_realtime ADD TABLE public.publications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.blog_posts;