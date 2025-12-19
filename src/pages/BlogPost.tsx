import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { 
  ArrowLeft, Calendar, Clock, Eye, MessageCircle, User, Send, 
  Copy, Check, Share2, Download, Facebook, Twitter, Linkedin, 
  Link as LinkIcon, Play, FileText
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css';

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

interface Attachment {
  name: string;
  url: string;
  type: 'pdf' | 'zip' | 'file';
  size?: string;
}

// Code block component with copy functionality
const CodeBlock = ({ language, children }: { language: string; children: string }) => {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => {
    await navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-4">
      <div className="absolute right-2 top-2 z-10">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 bg-background/80 hover:bg-background"
          onClick={handleCopy}
        >
          {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        customStyle={{
          margin: 0,
          borderRadius: '0.5rem',
          padding: '1rem',
        }}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
};

// Video embed component
const VideoEmbed = ({ url }: { url: string }) => {
  const getVideoId = (url: string) => {
    // YouTube
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s]+)/);
    if (ytMatch) return { type: 'youtube', id: ytMatch[1] };
    
    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return { type: 'vimeo', id: vimeoMatch[1] };
    
    return null;
  };

  const video = getVideoId(url);
  
  if (!video) {
    return (
      <div className="my-4 p-4 bg-muted rounded-lg text-center">
        <Play className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          Watch Video
        </a>
      </div>
    );
  }

  const embedUrl = video.type === 'youtube' 
    ? `https://www.youtube.com/embed/${video.id}`
    : `https://player.vimeo.com/video/${video.id}`;

  return (
    <div className="my-6 aspect-video rounded-lg overflow-hidden shadow-lg">
      <iframe
        src={embedUrl}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
};

// Image component with lightbox potential
const ImageBlock = ({ src, alt }: { src: string; alt?: string }) => {
  return (
    <figure className="my-6">
      <img 
        src={src} 
        alt={alt || ''} 
        className="w-full rounded-lg shadow-card"
        loading="lazy"
      />
      {alt && (
        <figcaption className="text-center text-sm text-muted-foreground mt-2 italic">
          {alt}
        </figcaption>
      )}
    </figure>
  );
};

// Download attachment component
const AttachmentDownload = ({ attachments }: { attachments: Attachment[] }) => {
  if (!attachments || attachments.length === 0) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'pdf': return <FileText className="h-5 w-5 text-red-500" />;
      default: return <Download className="h-5 w-5 text-primary" />;
    }
  };

  return (
    <Card className="shadow-card my-6">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Download className="h-5 w-5 text-primary" />
          Downloads
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {attachments.map((file, index) => (
            <a
              key={index}
              href={file.url}
              download
              className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                {getIcon(file.type)}
                <div>
                  <p className="font-medium text-sm">{file.name}</p>
                  {file.size && <p className="text-xs text-muted-foreground">{file.size}</p>}
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <Download className="h-4 w-4" />
              </Button>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [commentContent, setCommentContent] = useState('');

  // Sample attachments (in real app, these would come from the database)
  const [attachments] = useState<Attachment[]>([
    // { name: 'Project Code.zip', url: '#', type: 'zip', size: '2.5 MB' },
    // { name: 'Research Paper.pdf', url: '#', type: 'pdf', size: '1.2 MB' },
  ]);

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
        id, title, slug, excerpt, published_at, reading_time, featured_image,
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

  const handleShare = useCallback((platform: string) => {
    const url = window.location.href;
    const title = post?.title || '';
    
    const shareUrls: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
      linkedin: `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
    };

    if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      toast({ title: 'Link Copied', description: 'Blog post link copied to clipboard!' });
    } else {
      window.open(shareUrls[platform], '_blank', 'width=600,height=400');
    }
  }, [post, toast]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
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

      {/* Meta & Actions */}
      <section className="py-4 border-b border-border bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto flex flex-wrap gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-4 items-center text-sm">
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

            {/* Share Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Share2 className="mr-2 h-4 w-4" />
                  Share
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleShare('facebook')}>
                  <Facebook className="mr-2 h-4 w-4 text-blue-600" />
                  Facebook
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleShare('twitter')}>
                  <Twitter className="mr-2 h-4 w-4 text-sky-500" />
                  Twitter
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleShare('linkedin')}>
                  <Linkedin className="mr-2 h-4 w-4 text-blue-700" />
                  LinkedIn
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleShare('copy')}>
                  <LinkIcon className="mr-2 h-4 w-4" />
                  Copy Link
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </section>

      {/* Featured Image */}
      {post.featured_image && (
        <section className="py-8">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <img 
                src={post.featured_image} 
                alt={post.title}
                className="w-full rounded-lg shadow-card"
              />
            </div>
          </div>
        </section>
      )}

      {/* Content */}
      <section className="py-8">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <article className="prose prose-lg max-w-none dark:prose-invert">
              <ReactMarkdown
                remarkPlugins={[remarkMath, remarkGfm]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code({ node, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const isInline = !match;
                    
                    if (isInline) {
                      return (
                        <code className="px-1.5 py-0.5 bg-muted rounded text-sm font-mono" {...props}>
                          {children}
                        </code>
                      );
                    }
                    
                    return (
                      <CodeBlock language={match[1]}>
                        {String(children).replace(/\n$/, '')}
                      </CodeBlock>
                    );
                  },
                  img({ src, alt }) {
                    // Check if it's a video embed
                    if (src && (src.includes('youtube') || src.includes('youtu.be') || src.includes('vimeo'))) {
                      return <VideoEmbed url={src} />;
                    }
                    return <ImageBlock src={src || ''} alt={alt} />;
                  },
                  a({ href, children }) {
                    // Check for video links
                    if (href && (href.includes('youtube') || href.includes('youtu.be') || href.includes('vimeo'))) {
                      return <VideoEmbed url={href} />;
                    }
                    // Check for download links
                    if (href && (href.endsWith('.pdf') || href.endsWith('.zip') || href.endsWith('.rar'))) {
                      return (
                        <a 
                          href={href} 
                          download 
                          className="inline-flex items-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 no-underline"
                        >
                          <Download className="h-4 w-4" />
                          {children}
                        </a>
                      );
                    }
                    return (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        {children}
                      </a>
                    );
                  },
                  h1: ({ children }) => <h1 className="text-3xl font-bold mt-10 mb-4">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-2xl font-bold mt-8 mb-4">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-xl font-semibold mt-6 mb-3">{children}</h3>,
                  p: ({ children }) => <p className="text-muted-foreground mb-4 leading-relaxed">{children}</p>,
                  ul: ({ children }) => <ul className="list-disc ml-6 mb-4 space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal ml-6 mb-4 space-y-1">{children}</ol>,
                  li: ({ children }) => <li className="text-muted-foreground">{children}</li>,
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground my-4">
                      {children}
                    </blockquote>
                  ),
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-4">
                      <table className="min-w-full border border-border">{children}</table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="border border-border bg-muted px-4 py-2 text-left font-semibold">{children}</th>
                  ),
                  td: ({ children }) => (
                    <td className="border border-border px-4 py-2">{children}</td>
                  ),
                }}
              >
                {post.content}
              </ReactMarkdown>
            </article>

            {/* Attachments/Downloads */}
            <AttachmentDownload attachments={attachments} />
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
                    {related.featured_image && (
                      <div className="h-32 overflow-hidden rounded-t-lg">
                        <img 
                          src={related.featured_image} 
                          alt={related.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardContent className="pt-4">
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