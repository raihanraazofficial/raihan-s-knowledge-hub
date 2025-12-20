import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, Save, Eye, Link as LinkIcon, Plus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { MarkdownEditor } from '@/components/blog/MarkdownEditor';
import { TagSelector } from '@/components/admin/TagSelector';
import { MarkdownGuide } from '@/components/blog/MarkdownGuide';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const postSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  slug: z.string().min(1, 'Slug is required').max(200).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase with hyphens only'),
  excerpt: z.string().max(500).optional(),
  content: z.string().min(1, 'Content is required'),
  featured_image: z.string().url().optional().or(z.literal('')),
  status: z.enum(['draft', 'published', 'scheduled']),
  category_id: z.string().optional(),
  is_featured: z.boolean(),
  meta_title: z.string().max(60).optional(),
  meta_description: z.string().max(160).optional(),
  reading_time: z.number().min(1).max(120).optional(),
});

type PostFormData = z.infer<typeof postSchema>;

export default function BloggerPostEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = !!id && id !== 'new';
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Check if user has blogger role
  const { data: hasRole, isLoading: roleLoading } = useQuery({
    queryKey: ['user-role-blogger', user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .in('role', ['blogger', 'admin']);
      if (error) throw error;
      return data && data.length > 0;
    },
    enabled: !!user,
  });

  const form = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      featured_image: '',
      status: 'draft',
      category_id: '',
      is_featured: false,
      meta_title: '',
      meta_description: '',
      reading_time: 5,
    },
  });

  const { data: post, isLoading: postLoading } = useQuery({
    queryKey: ['blogger-post', id],
    queryFn: async () => {
      if (!isEditing || !user) return null;
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('id', id)
        .eq('author_id', user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: isEditing && !!user && hasRole,
  });

  const { data: postTags } = useQuery({
    queryKey: ['blogger-post-tags', id],
    queryFn: async () => {
      if (!isEditing) return [];
      const { data, error } = await supabase
        .from('blog_post_tags')
        .select('tag_id')
        .eq('post_id', id);
      if (error) throw error;
      return data.map((t) => t.tag_id);
    },
    enabled: isEditing && hasRole,
  });

  const { data: categories } = useQuery({
    queryKey: ['blog-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blog_categories')
        .select('id, name')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (post) {
      form.reset({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt || '',
        content: post.content,
        featured_image: post.featured_image || '',
        status: (post.status as 'draft' | 'published' | 'scheduled') || 'draft',
        category_id: post.category_id || '',
        is_featured: post.is_featured || false,
        meta_title: post.meta_title || '',
        meta_description: post.meta_description || '',
        reading_time: post.reading_time || 5,
      });
    }
  }, [post, form]);

  useEffect(() => {
    if (postTags) {
      setSelectedTags(postTags);
    }
  }, [postTags]);

  const saveMutation = useMutation({
    mutationFn: async (data: PostFormData) => {
      if (!user) throw new Error('Not authenticated');
      
      const postData = {
        title: data.title,
        slug: data.slug,
        content: data.content,
        excerpt: data.excerpt || null,
        featured_image: data.featured_image || null,
        status: data.status,
        category_id: data.category_id || null,
        is_featured: data.is_featured,
        meta_title: data.meta_title || null,
        meta_description: data.meta_description || null,
        reading_time: data.reading_time || 5,
        author_id: user.id,
        published_at: data.status === 'published' ? new Date().toISOString() : null,
      };

      let postId = id;

      if (isEditing) {
        const { error } = await supabase
          .from('blog_posts')
          .update(postData)
          .eq('id', id)
          .eq('author_id', user.id);
        if (error) throw error;
      } else {
        const { data: newPost, error } = await supabase
          .from('blog_posts')
          .insert([postData])
          .select('id')
          .single();
        if (error) throw error;
        postId = newPost.id;
      }

      // Update tags
      if (postId) {
        await supabase.from('blog_post_tags').delete().eq('post_id', postId);
        if (selectedTags.length > 0) {
          const tagInserts = selectedTags.map((tagId) => ({
            post_id: postId,
            tag_id: tagId,
          }));
          const { error: tagError } = await supabase
            .from('blog_post_tags')
            .insert(tagInserts);
          if (tagError) throw tagError;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blogger-posts'] });
      queryClient.invalidateQueries({ queryKey: ['blogger-stats'] });
      toast({ title: `Post ${isEditing ? 'updated' : 'created'} successfully` });
      navigate('/blogger');
    },
    onError: (error: Error) => {
      toast({
        title: `Failed to ${isEditing ? 'update' : 'create'} post`,
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleTitleChange = (title: string) => {
    form.setValue('title', title);
    if (!isEditing || !form.getValues('slug')) {
      form.setValue('slug', generateSlug(title));
    }
  };

  if (authLoading || roleLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-48 mb-8" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </Layout>
    );
  }

  if (!user || !hasRole) {
    return (
      <Layout>
        <div className="container py-12 text-center">
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-4">You need blogger permissions to access this page.</p>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </Layout>
    );
  }

  if (postLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-48 mb-8" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container max-w-5xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/blogger')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">{isEditing ? 'Edit Post' : 'New Post'}</h1>
                <p className="text-muted-foreground">
                  {isEditing ? 'Update your blog post' : 'Create a new blog post'}
                </p>
              </div>
            </div>
            {isEditing && form.getValues('status') === 'published' && (
              <Button variant="outline" asChild>
                <a href={`/blog/${form.getValues('slug')}`} target="_blank" rel="noopener noreferrer">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </a>
              </Button>
            )}
          </div>

          {/* Markdown Guide */}
          <MarkdownGuide />

          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => saveMutation.mutate(data))} className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-3">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Content</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter post title"
                                {...field}
                                onChange={(e) => handleTitleChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="slug"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Slug</FormLabel>
                            <FormControl>
                              <Input placeholder="post-url-slug" {...field} />
                            </FormControl>
                            <FormDescription>URL-friendly identifier</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="excerpt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Excerpt</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Brief summary of the post"
                                rows={3}
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>Short description for previews</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="content"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Content (Markdown)</FormLabel>
                            <FormControl>
                              <MarkdownEditor
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Write your post content in Markdown..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  {/* SEO Settings */}
                  <Card>
                    <CardHeader>
                      <CardTitle>SEO Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="meta_title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Meta Title</FormLabel>
                            <FormControl>
                              <Input placeholder="SEO title (max 60 chars)" {...field} />
                            </FormControl>
                            <FormDescription>{field.value?.length || 0}/60 characters</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="meta_description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Meta Description</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="SEO description (max 160 chars)"
                                rows={2}
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>{field.value?.length || 0}/160 characters</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Publish</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Status</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="published">Published</SelectItem>
                                <SelectItem value="scheduled">Scheduled</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="is_featured"
                        render={({ field }) => (
                          <FormItem className="flex items-center justify-between rounded-lg border p-3">
                            <div className="space-y-0.5">
                              <FormLabel>Featured</FormLabel>
                              <FormDescription>Show in featured section</FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
                        {saveMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            {isEditing ? 'Update Post' : 'Create Post'}
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="category_id"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center justify-between">
                              <FormLabel>Category</FormLabel>
                              <Dialog open={showNewCategory} onOpenChange={setShowNewCategory}>
                                <DialogTrigger asChild>
                                  <Button type="button" variant="ghost" size="sm" className="h-6 text-xs">
                                    <Plus className="h-3 w-3 mr-1" />
                                    New
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Create New Category</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4 pt-4">
                                    <div className="space-y-2">
                                      <FormLabel>Category Name</FormLabel>
                                      <Input
                                        placeholder="Enter category name"
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                      />
                                    </div>
                                    <Button
                                      type="button"
                                      onClick={async () => {
                                        if (!newCategoryName.trim()) return;
                                        const slug = newCategoryName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
                                        const { data, error } = await supabase
                                          .from('blog_categories')
                                          .insert([{ name: newCategoryName.trim(), slug }])
                                          .select('id')
                                          .single();
                                        if (error) {
                                          toast({ title: 'Failed to create category', description: error.message, variant: 'destructive' });
                                        } else {
                                          toast({ title: 'Category created successfully' });
                                          queryClient.invalidateQueries({ queryKey: ['blog-categories'] });
                                          field.onChange(data.id);
                                          setNewCategoryName('');
                                          setShowNewCategory(false);
                                        }
                                      }}
                                      className="w-full"
                                    >
                                      Create Category
                                    </Button>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {categories?.map((category) => (
                                  <SelectItem key={category.id} value={category.id}>
                                    {category.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-2">
                        <FormLabel>Tags</FormLabel>
                        <TagSelector
                          value={selectedTags}
                          onChange={setSelectedTags}
                        />
                        <FormDescription>Select tags for this post</FormDescription>
                      </div>

                      <FormField
                        control={form.control}
                        name="featured_image"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Featured Image URL</FormLabel>
                            <FormControl>
                              <div className="space-y-3">
                                <div className="relative">
                                  <Input
                                    placeholder="https://example.com/image.jpg"
                                    {...field}
                                    className="pl-9"
                                  />
                                  <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                </div>
                                {field.value && (
                                  <div className="relative rounded-lg border overflow-hidden">
                                    <img
                                      src={field.value}
                                      alt="Featured preview"
                                      className="w-full h-32 object-cover"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            </FormControl>
                            <FormDescription>Paste an image URL</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="reading_time"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Reading Time (minutes)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={120}
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 5)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </form>
          </Form>
        </div>
      </section>
    </Layout>
  );
}