-- Allow bloggers to manage their own posts

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Admins can manage posts" ON blog_posts;

-- Create new policies that allow both admins and bloggers
CREATE POLICY "Admins can manage all posts" 
ON blog_posts 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Bloggers can insert their own posts" 
ON blog_posts 
FOR INSERT 
WITH CHECK (
  auth.uid() = author_id 
  AND has_role(auth.uid(), 'blogger'::app_role)
);

CREATE POLICY "Bloggers can update their own posts" 
ON blog_posts 
FOR UPDATE 
USING (
  auth.uid() = author_id 
  AND has_role(auth.uid(), 'blogger'::app_role)
);

CREATE POLICY "Bloggers can delete their own posts" 
ON blog_posts 
FOR DELETE 
USING (
  auth.uid() = author_id 
  AND has_role(auth.uid(), 'blogger'::app_role)
);

CREATE POLICY "Bloggers can view their own posts" 
ON blog_posts 
FOR SELECT 
USING (
  auth.uid() = author_id 
  AND has_role(auth.uid(), 'blogger'::app_role)
);

-- Allow bloggers to manage blog_post_tags for their own posts
DROP POLICY IF EXISTS "Admins can manage post_tags" ON blog_post_tags;

CREATE POLICY "Admins can manage all post_tags" 
ON blog_post_tags 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Bloggers can manage their own post_tags" 
ON blog_post_tags 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM blog_posts 
    WHERE blog_posts.id = blog_post_tags.post_id 
    AND blog_posts.author_id = auth.uid()
  )
  AND has_role(auth.uid(), 'blogger'::app_role)
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM blog_posts 
    WHERE blog_posts.id = blog_post_tags.post_id 
    AND blog_posts.author_id = auth.uid()
  )
  AND has_role(auth.uid(), 'blogger'::app_role)
);