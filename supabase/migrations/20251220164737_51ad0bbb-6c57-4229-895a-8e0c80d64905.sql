-- Create table for blog post reactions
CREATE TABLE IF NOT EXISTS public.post_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'love', 'celebrate', 'wow', 'sad')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id, reaction_type)
);

-- Create table for project comments
CREATE TABLE IF NOT EXISTS public.project_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID,
  author_name TEXT NOT NULL,
  author_email TEXT,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES public.project_comments(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for project reactions
CREATE TABLE IF NOT EXISTS public.project_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'love', 'celebrate', 'wow', 'sad')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, user_id, reaction_type)
);

-- Create table for publication comments
CREATE TABLE IF NOT EXISTS public.publication_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  publication_id UUID NOT NULL REFERENCES public.publications(id) ON DELETE CASCADE,
  user_id UUID,
  author_name TEXT NOT NULL,
  author_email TEXT,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES public.publication_comments(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for publication reactions
CREATE TABLE IF NOT EXISTS public.publication_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  publication_id UUID NOT NULL REFERENCES public.publications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'love', 'celebrate', 'wow', 'sad')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(publication_id, user_id, reaction_type)
);

-- Enable RLS on all new tables
ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publication_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publication_reactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for post_reactions
CREATE POLICY "Anyone can view post reactions" ON public.post_reactions FOR SELECT USING (true);
CREATE POLICY "Authenticated users can add reactions" ON public.post_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove their own reactions" ON public.post_reactions FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for project_comments
CREATE POLICY "Approved comments are viewable by everyone" ON public.project_comments FOR SELECT USING (status = 'approved' OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can create comments" ON public.project_comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage all comments" ON public.project_comments FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for project_reactions
CREATE POLICY "Anyone can view project reactions" ON public.project_reactions FOR SELECT USING (true);
CREATE POLICY "Authenticated users can add project reactions" ON public.project_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove their own project reactions" ON public.project_reactions FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for publication_comments
CREATE POLICY "Approved pub comments are viewable" ON public.publication_comments FOR SELECT USING (status = 'approved' OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Anyone can create pub comments" ON public.publication_comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage all pub comments" ON public.publication_comments FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for publication_reactions
CREATE POLICY "Anyone can view pub reactions" ON public.publication_reactions FOR SELECT USING (true);
CREATE POLICY "Authenticated users can add pub reactions" ON public.publication_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove their own pub reactions" ON public.publication_reactions FOR DELETE USING (auth.uid() = user_id);

-- Enable realtime for reactions tables
ALTER PUBLICATION supabase_realtime ADD TABLE post_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE project_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE publication_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE project_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE publication_comments;