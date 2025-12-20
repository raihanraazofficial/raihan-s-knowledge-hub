-- Drop existing policies for post_reactions
DROP POLICY IF EXISTS "Anyone can view post reactions" ON public.post_reactions;
DROP POLICY IF EXISTS "Users can manage their own reactions" ON public.post_reactions;

-- Create new policies allowing anonymous reactions
CREATE POLICY "Anyone can view post reactions" 
ON public.post_reactions 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert post reactions" 
ON public.post_reactions 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can delete post reactions" 
ON public.post_reactions 
FOR DELETE 
USING (true);

-- Drop existing policies for project_reactions
DROP POLICY IF EXISTS "Anyone can view project reactions" ON public.project_reactions;
DROP POLICY IF EXISTS "Anyone can react to projects" ON public.project_reactions;
DROP POLICY IF EXISTS "Users can manage their reactions" ON public.project_reactions;

-- Create new policies allowing anonymous reactions
CREATE POLICY "Anyone can view project reactions" 
ON public.project_reactions 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert project reactions" 
ON public.project_reactions 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can delete project reactions" 
ON public.project_reactions 
FOR DELETE 
USING (true);

-- Drop existing policies for publication_reactions
DROP POLICY IF EXISTS "Anyone can view publication reactions" ON public.publication_reactions;
DROP POLICY IF EXISTS "Anyone can react to publications" ON public.publication_reactions;
DROP POLICY IF EXISTS "Users can manage their reactions" ON public.publication_reactions;

-- Create new policies allowing anonymous reactions
CREATE POLICY "Anyone can view publication reactions" 
ON public.publication_reactions 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert publication reactions" 
ON public.publication_reactions 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can delete publication reactions" 
ON public.publication_reactions 
FOR DELETE 
USING (true);

-- Also update blog_comments, project_comments, publication_comments to allow anyone to insert
DROP POLICY IF EXISTS "Anyone can create comments" ON public.blog_comments;
CREATE POLICY "Anyone can create comments" 
ON public.blog_comments 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can insert project comments" ON public.project_comments;
CREATE POLICY "Anyone can insert project comments" 
ON public.project_comments 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can insert publication comments" ON public.publication_comments;
CREATE POLICY "Anyone can insert publication comments" 
ON public.publication_comments 
FOR INSERT 
WITH CHECK (true);

-- Update select policies for comments to show all (not just approved)
DROP POLICY IF EXISTS "Approved comments are viewable by everyone" ON public.blog_comments;
CREATE POLICY "Anyone can view blog comments" 
ON public.blog_comments 
FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Anyone can view approved project comments" ON public.project_comments;
DROP POLICY IF EXISTS "Anyone can view project comments" ON public.project_comments;
CREATE POLICY "Anyone can view project comments" 
ON public.project_comments 
FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Anyone can view approved publication comments" ON public.publication_comments;
DROP POLICY IF EXISTS "Anyone can view publication comments" ON public.publication_comments;
CREATE POLICY "Anyone can view publication comments" 
ON public.publication_comments 
FOR SELECT 
USING (true);