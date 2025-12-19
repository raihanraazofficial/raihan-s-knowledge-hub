import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Calendar, Clock, Eye, MessageCircle, User, Send } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string | null;
  published_at: string;
  reading_time: number;
  view_count: number;
  meta_title: string | null;
  meta_description: string | null;
  category: { id: string; name: string; slug: string } | null;
  series: { id: string; name: string; slug: string } | null;
}

interface Comment {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
  parent_id: string | null;
  replies?: Comment[];
}

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  
  // Comment form state
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [commentContent, setCommentContent] = useState('');

  useEffect(() => {
    if (slug) {
      fetchPost();
    }
  }, [slug]);

  const fetchPost = async () => {
    const { data, error } = await supabase
      .from('blog_posts')
      .select(`
        id, title, slug, excerpt, content, featured_image, published_at,
        reading_time, view_count, meta_title, meta_description,
        category:blog_categories(id, name, slug),
        series:blog_series(id, name, slug)
      `)
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!error && data) {
      setPost(data);
      fetchComments(data.id);
      fetchRelatedPosts(data.category?.id, data.id);
    }
    setLoading(false);
  };

  const fetchComments = async (postId: string) => {
    const { data } = await supabase
      .from('blog_comments')
      .select('id, author_name, content, created_at, parent_id')
      .eq('post_id', postId)
      .eq('status', 'approved')
      .order('created_at', { ascending: true });

    if (data) {
      // Organize comments into threads
      const topLevel = data.filter(c => !c.parent_id);
      const replies = data.filter(c => c.parent_id);
      
      const threaded = topLevel.map(comment => ({
        ...comment,
        replies: replies.filter(r => r.parent_id === comment.id)
      }));
      
      setComments(threaded);
    }
  };

  const fetchRelatedPosts = async (categoryId: string | undefined, currentId: string) => {
    if (!categoryId) return;
    
    const { data } = await supabase
      .from('blog_posts')
      .select(`
        id, title, slug, excerpt, published_at, reading_time,
        category:blog_categories(id, name, slug)
      `)
      .eq('category_id', categoryId)
      .eq('status', 'published')
      .neq('id', currentId)
      .limit(3);

    if (data) setRelatedPosts(data as BlogPost[]);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!authorName.trim() || !commentContent.trim()) {
      toast({
        title: 'Missing Information',
        description: 'Please provide your name and comment.',
        variant: 'destructive'
      });
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from('blog_comments').insert({
      post_id: post?.id,
      user_id: user?.id || null,
      author_name: authorName.trim(),
      author_email: authorEmail.trim() || null,
      content: commentContent.trim(),
      status: 'pending'
    });

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to submit comment. Please try again.',
        variant: 'destructive'
      });
    } else {
      toast({
        title: 'Comment Submitted',
        description: 'Your comment will appear after moderation approval.'
      });
      setCommentContent('');
    }
    
    setSubmitting(false);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    });
  };

  // Simple markdown-like rendering for code blocks
  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const codeContent = part.slice(3, -3);
        const firstNewline = codeContent.indexOf('\n');
        const language = firstNewline > 0 ? codeContent.slice(0, firstNewline) : '';
        const code = firstNewline > 0 ? codeContent.slice(firstNewline + 1) : codeContent;
        
        return (
          <pre key={index} className="bg-muted p-4 rounded-md overflow-x-auto my-4 text-sm">
            <code>{code}</code>
          </pre>
        );
      }
      
      // Process headings and paragraphs
      return part.split('\n\n').map((paragraph, pIndex) => {
        if (paragraph.startsWith('## ')) {
          return <h2 key={`${index}-${pIndex}`} className="text-2xl font-bold mt-8 mb-4">{paragraph.slice(3)}</h2>;
        }
        if (paragraph.startsWith('### ')) {
          return <h3 key={`${index}-${pIndex}`} className="text-xl font-semibold mt-6 mb-3">{paragraph.slice(4)}</h3>;
        }
        if (paragraph.startsWith('1. ') || paragraph.startsWith('- ')) {
          const items = paragraph.split('\n').filter(Boolean);
          const isOrdered = paragraph.startsWith('1.');
          const ListTag = isOrdered ? 'ol' : 'ul';
          return (
            <ListTag key={`${index}-${pIndex}`} className={`my-4 ml-6 ${isOrdered ? 'list-decimal' : 'list-disc'}`}>
              {items.map((item, iIndex) => (
                <li key={iIndex} className="mb-1">
                  {item.replace(/^\d+\.\s*|-\s*/, '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}
                </li>
              ))}
            </ListTag>
          );
        }
        if (paragraph.trim()) {
          return (
            <p key={`${index}-${pIndex}`} className="text-muted-foreground mb-4 leading-relaxed">
              {paragraph}
            </p>
          );
        }
        return null;
      });
    });
  };

  if (loading) {
    return (
      <Layout>
        <section className="hero-gradient text-primary-foreground py-16">
          <div className="container">
            <Skeleton className="h-10 w-3/4 max-w-xl mx-auto bg-primary-foreground/20" />
          </div>
        </section>
      </Layout>
    );
  }

  if (!post) {
    return (
      <Layout>
        <div className="container py-24 text-center">
          <h1 className="text-2xl font-bold mb-4">Article Not Found</h1>
          <Button asChild>
            <Link to="/blog">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Blog
            </Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Hero */}
      <section className="hero-gradient text-primary-foreground py-16 md:py-20">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <Button asChild variant="ghost" size="sm" className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10 mb-6">
              <Link to="/blog">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Blog
              </Link>
            </Button>
            {post.category && (
              <Badge variant="secondary" className="mb-4">{post.category.name}</Badge>
            )}
            <h1 className="text-3xl md:text-5xl font-bold mb-4">{post.title}</h1>
            <p className="text-xl opacity-90">{post.excerpt}</p>
          </div>
        </div>
      </section>

      {/* Meta */}
      <section className="py-4 border-b border-border bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto flex flex-wrap gap-6 items-center text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span>{formatDate(post.published_at)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span>{post.reading_time} min read</span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              <span>{post.view_count} views</span>
            </div>
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-primary" />
              <span>{comments.length} comments</span>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <article className="prose prose-lg max-w-none">
              {renderContent(post.content)}
            </article>
          </div>
        </div>
      </section>

      {/* Comments Section */}
      <section className="py-12 bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-8 flex items-center gap-2">
              <MessageCircle className="h-6 w-6 text-primary" />
              Comments ({comments.length})
            </h2>

            {/* Comment Form */}
            <Card className="shadow-card mb-8">
              <CardHeader>
                <CardTitle className="text-lg">Leave a Comment</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitComment} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name *</Label>
                      <Input
                        id="name"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        placeholder="Your name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email (optional)</Label>
                      <Input
                        id="email"
                        type="email"
                        value={authorEmail}
                        onChange={(e) => setAuthorEmail(e.target.value)}
                        placeholder="your@email.com"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="comment">Comment *</Label>
                    <Textarea
                      id="comment"
                      value={commentContent}
                      onChange={(e) => setCommentContent(e.target.value)}
                      placeholder="Share your thoughts..."
                      rows={4}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={submitting}>
                    <Send className="mr-2 h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Submit Comment'}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Comments are moderated and will appear after approval.
                  </p>
                </form>
              </CardContent>
            </Card>

            {/* Comments List */}
            {comments.length > 0 ? (
              <div className="space-y-6">
                {comments.map(comment => (
                  <Card key={comment.id} className="shadow-card">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold">{comment.author_name}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(comment.created_at)}
                            </span>
                          </div>
                          <p className="text-muted-foreground">{comment.content}</p>
                          
                          {/* Replies */}
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="mt-4 pl-4 border-l-2 border-border space-y-4">
                              {comment.replies.map(reply => (
                                <div key={reply.id} className="flex items-start gap-3">
                                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-medium text-sm">{reply.author_name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {formatDate(reply.created_at)}
                                      </span>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{reply.content}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No comments yet. Be the first to share your thoughts!
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="py-12">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold mb-6">Related Articles</h2>
              <div className="grid md:grid-cols-3 gap-6">
                {relatedPosts.map(related => (
                  <Card key={related.id} className="shadow-card hover:shadow-lg transition-shadow">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold mb-2 line-clamp-2">
                        <Link to={`/blog/${related.slug}`} className="hover:text-primary transition-colors">
                          {related.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{related.excerpt}</p>
                      <div className="text-xs text-muted-foreground flex items-center gap-2">
                        <Clock className="h-3 w-3" />
                        {related.reading_time} min read
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}