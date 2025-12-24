import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { 
  ArrowLeft, Calendar, Clock, Eye, MessageCircle, User, Send, 
  Copy, Check, Share2, Download, Facebook, Twitter, Linkedin, 
  Link as LinkIcon, Play, FileText, BookOpen, ChevronRight,
  Mail, Globe, Bookmark, ThumbsUp, Printer, List, X
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css';
import { AIInsights } from '@/components/ai/AIInsights';
import SEOHead from '@/components/SEOHead';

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
  author_id: string | null;
  category: { id: string; name: string; slug: string } | null;
  series: { id: string; name: string; slug: string } | null;
}

interface Author {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  email: string | null;
}

interface Comment {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
  parent_id: string | null;
  replies?: Comment[];
}

interface TOCItem {
  id: string;
  text: string;
  level: number;
}

interface Attachment {
  name: string;
  url: string;
  type: 'pdf' | 'zip' | 'file';
  size?: string;
}

interface PostReaction {
  reaction_type: string;
  count: number;
}

const REACTION_TYPES = ['👍', '❤️', '🎉', '😮', '😢'];

// Code block component with copy functionality
const CodeBlock = ({ language, children }: { language: string; children: string }) => {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => {
    await navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-6 rounded-xl overflow-hidden border border-border shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {language || 'code'}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={handleCopy}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 mr-1 text-green-500" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 mr-1" />
              Copy
            </>
          )}
        </Button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        customStyle={{
          margin: 0,
          borderRadius: 0,
          padding: '1.25rem',
          fontSize: '0.875rem',
        }}
        showLineNumbers
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
};

// Video embed component - memoized to prevent re-renders on scroll
const VideoEmbed = React.memo(({ url }: { url: string }) => {
  const getVideoId = (url: string) => {
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s]+)/);
    if (ytMatch) return { type: 'youtube', id: ytMatch[1] };
    
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return { type: 'vimeo', id: vimeoMatch[1] };
    
    return null;
  };

  const video = getVideoId(url);
  
  if (!video) {
    return (
      <div className="my-6 p-6 bg-muted rounded-xl text-center border border-border">
        <Play className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
          Watch Video
        </a>
      </div>
    );
  }

  const embedUrl = video.type === 'youtube' 
    ? `https://www.youtube.com/embed/${video.id}`
    : `https://player.vimeo.com/video/${video.id}`;

  return (
    <div className="my-8 aspect-video rounded-xl overflow-hidden shadow-lg border border-border">
      <iframe
        src={embedUrl}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
});

// Image component
const ImageBlock = ({ src, alt }: { src: string; alt?: string }) => {
  return (
    <figure className="my-8">
      <img 
        src={src} 
        alt={alt || ''} 
        className="w-full rounded-xl shadow-lg border border-border"
        loading="lazy"
      />
      {alt && (
        <figcaption className="text-center text-sm text-muted-foreground mt-3 italic">
          {alt}
        </figcaption>
      )}
    </figure>
  );
};

// Table of Contents Component
const TableOfContents = ({ items, activeId }: { items: TOCItem[]; activeId: string }) => {
  if (items.length === 0) return null;

  return (
    <nav className="space-y-1">
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={`block py-1.5 text-sm transition-all duration-200 border-l-2 ${
            activeId === item.id
              ? 'border-primary text-primary font-medium bg-primary/5'
              : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
          }`}
          style={{ paddingLeft: `${(item.level - 1) * 12 + 12}px` }}
        >
          {item.text}
        </a>
      ))}
    </nav>
  );
};

// Author Card Component
const AuthorCard = ({ author, publishedAt }: { author: Author | null; publishedAt: string }) => {
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    });
  };

  return (
    <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-xl border border-border">
      <Avatar className="h-14 w-14 border-2 border-primary/20">
        <AvatarImage src={author?.avatar_url || ''} alt={author?.full_name || 'Author'} />
        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
          {author?.full_name?.charAt(0) || 'A'}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Written by</p>
        <h4 className="font-semibold text-foreground">{author?.full_name || 'Anonymous'}</h4>
        <p className="text-sm text-muted-foreground">{formatDate(publishedAt)}</p>
      </div>
    </div>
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
    <Card className="shadow-sm border-border my-8">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Download className="h-5 w-5 text-primary" />
          Attachments & Downloads
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {attachments.map((file, index) => (
            <a
              key={index}
              href={file.url}
              download
              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors border border-transparent hover:border-border"
            >
              <div className="flex items-center gap-3">
                {getIcon(file.type)}
                <div>
                  <p className="font-medium text-sm">{file.name}</p>
                  {file.size && <p className="text-xs text-muted-foreground">{file.size}</p>}
                </div>
              </div>
              <Button variant="ghost" size="sm" className="h-8">
                <Download className="h-4 w-4" />
              </Button>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Related Post Card
const RelatedPostCard = ({ post }: { post: BlogPost }) => {
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Link to={`/blog/${post.slug}`} className="group block">
      <Card className="h-full border-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg overflow-hidden">
        {post.featured_image && (
          <div className="h-40 overflow-hidden">
            <img 
              src={post.featured_image} 
              alt={post.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        )}
        <CardContent className="p-4">
          {post.category && (
            <Badge variant="secondary" className="mb-2 text-xs">{post.category.name}</Badge>
          )}
          <h3 className="font-semibold mb-2 line-clamp-2 group-hover:text-primary transition-colors">
            {post.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{post.excerpt}</p>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(post.published_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {post.reading_time} min
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [author, setAuthor] = useState<Author | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [activeHeading, setActiveHeading] = useState('');
  const [readProgress, setReadProgress] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);
  const [showTocSidebar, setShowTocSidebar] = useState(true);
  
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [commentContent, setCommentContent] = useState('');

  const [attachments] = useState<Attachment[]>([]);
  const [reactions, setReactions] = useState<PostReaction[]>([]);
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [realtimeViewCount, setRealtimeViewCount] = useState(0);

  // Font mapping for custom font syntax
  const FONT_MAP: Record<string, string> = {
    'dancing-script': "'Dancing Script', cursive",
    'noto-sans-bengali': "'Noto Sans Bengali', sans-serif",
    'hind-siliguri': "'Hind Siliguri', sans-serif",
    'playfair': "'Playfair Display', serif",
    'poppins': "'Poppins', sans-serif",
    'roboto': "'Roboto', sans-serif",
    'inter': "'Inter', sans-serif",
    'lora': "'Lora', serif",
    'oswald': "'Oswald', sans-serif",
    'montserrat': "'Montserrat', sans-serif",
  };

  // Process custom markdown directives
  const processedContent = useMemo(() => {
    if (!post?.content) return '';
    let processed = post.content;

    // Font syntax: ::font[fontname]{text} or ::font{fontname}{text}
    processed = processed.replace(
      /::font\[([^\]]+)\]\{([^}]+)\}/g,
      (_, fontName, text) => {
        const fontFamily = FONT_MAP[fontName] || `'${fontName}', sans-serif`;
        return `<span style="font-family: ${fontFamily}; font-size: 1.5em;">${text}</span>`;
      }
    );
    processed = processed.replace(
      /::font\{([^}]+)\}\{([^}]+)\}/g,
      (_, fontName, text) => {
        const fontFamily = FONT_MAP[fontName] || `'${fontName}', sans-serif`;
        return `<span style="font-family: ${fontFamily}; font-size: 1.5em;">${text}</span>`;
      }
    );

    // Video embed: ::video[URL] - convert to HTML marker for proper rendering
    processed = processed.replace(
      /::video\[(https?:\/\/[^\]]+)\]/g,
      (_, url) => `\n\n<video-embed url="${url}"></video-embed>\n\n`
    );

    // Task lists: - [ ] and - [x]
    processed = processed.replace(/^- \[ \] (.+)$/gm, '- ☐ $1');
    processed = processed.replace(/^- \[x\] (.+)$/gm, '- ☑ $1');

    // Highlight: ==text==
    processed = processed.replace(/==([^=]+)==/g, '<mark class="bg-yellow-200 dark:bg-yellow-900/50 px-1 rounded">$1</mark>');

    return processed;
  }, [post?.content]);

  // Extract TOC from content
  const tocItems = useMemo(() => {
    if (!post?.content) return [];
    const headingRegex = /^(#{1,3})\s+(.+)$/gm;
    const items: TOCItem[] = [];
    let match;
    
    while ((match = headingRegex.exec(post.content)) !== null) {
      const level = match[1].length;
      const text = match[2].replace(/[*_`]/g, '');
      const id = text.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
      items.push({ id, text, level });
    }
    
    return items;
  }, [post?.content]);

  // Track reading progress
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = (scrollTop / docHeight) * 100;
      setReadProgress(Math.min(progress, 100));

      // Update active heading
      const headings = document.querySelectorAll('h1[id], h2[id], h3[id]');
      let current = '';
      headings.forEach((heading) => {
        const rect = heading.getBoundingClientRect();
        if (rect.top <= 100) {
          current = heading.id;
        }
      });
      setActiveHeading(current);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (slug) {
      fetchPost();
    }
  }, [slug]);

  // Realtime subscription for views and reactions
  useEffect(() => {
    if (!post?.id) return;

    const channel = supabase
      .channel(`blog_post_${post.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'blog_posts',
          filter: `id=eq.${post.id}`
        },
        (payload) => {
          if (payload.new.view_count) {
            setRealtimeViewCount(payload.new.view_count);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_reactions',
          filter: `post_id=eq.${post.id}`
        },
        () => {
          fetchReactions(post.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [post?.id]);

  const fetchPost = async () => {
    const { data, error } = await supabase
      .from('blog_posts')
      .select(`
        id, title, slug, excerpt, content, featured_image, published_at,
        reading_time, view_count, meta_title, meta_description, author_id,
        category:blog_categories(id, name, slug),
        series:blog_series(id, name, slug)
      `)
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!error && data) {
      setPost(data);
      setRealtimeViewCount(data.view_count || 0);
      fetchComments(data.id);
      fetchRelatedPosts(data.category?.id, data.id);
      fetchReactions(data.id);
      if (data.author_id) {
        fetchAuthor(data.author_id);
      }
      // Increment view count on page visit
      const newViewCount = (data.view_count || 0) + 1;
      const { error: updateError } = await supabase
        .from('blog_posts')
        .update({ view_count: newViewCount })
        .eq('id', data.id);
      
      if (!updateError) {
        setRealtimeViewCount(newViewCount);
      }
    }
    setLoading(false);
  };

  const fetchReactions = async (postId: string) => {
    const { data } = await supabase
      .from('post_reactions')
      .select('reaction_type')
      .eq('post_id', postId);
    
    if (data) {
      const counts = REACTION_TYPES.map(type => ({
        reaction_type: type,
        count: data.filter(r => r.reaction_type === type).length
      }));
      setReactions(counts);
    }

    // Check user's reaction (using localStorage for anonymous users)
    const savedReaction = localStorage.getItem(`post_reaction_${postId}`);
    if (savedReaction) {
      setUserReaction(savedReaction);
    }
  };

  const handleReaction = async (reactionType: string) => {
    if (!post) return;

    const anonymousUserId = localStorage.getItem('anonymous_user_id') || crypto.randomUUID();
    localStorage.setItem('anonymous_user_id', anonymousUserId);

    const previousReaction = userReaction;
    
    if (previousReaction === reactionType) {
      // Remove reaction - optimistic update
      setUserReaction(null);
      localStorage.removeItem(`post_reaction_${post.id}`);
      setReactions(prev => prev.map(r => 
        r.reaction_type === reactionType 
          ? { ...r, count: Math.max(0, r.count - 1) }
          : r
      ));

      // Remove from DB
      await supabase
        .from('post_reactions')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', anonymousUserId);
    } else {
      // Add/change reaction - optimistic update
      setUserReaction(reactionType);
      localStorage.setItem(`post_reaction_${post.id}`, reactionType);
      setReactions(prev => prev.map(r => {
        if (r.reaction_type === reactionType) {
          return { ...r, count: r.count + 1 };
        }
        if (r.reaction_type === previousReaction) {
          return { ...r, count: Math.max(0, r.count - 1) };
        }
        return r;
      }));

      // First delete previous reaction
      if (previousReaction) {
        await supabase
          .from('post_reactions')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', anonymousUserId);
      }
      // Add new reaction
      await supabase
        .from('post_reactions')
        .insert({
          post_id: post.id,
          user_id: anonymousUserId,
          reaction_type: reactionType
        });
    }
    
    // Refresh from DB to ensure accuracy
    fetchReactions(post.id);
  };

  const fetchAuthor = async (authorId: string) => {
    // Use public_profiles view to exclude email for privacy
    const { data } = await supabase
      .from('public_profiles')
      .select('id, full_name, avatar_url, bio')
      .eq('id', authorId)
      .maybeSingle();
    
    if (data) setAuthor({ ...data, email: null });
  };

  const fetchComments = async (postId: string) => {
    const { data } = await supabase
      .from('blog_comments')
      .select('id, author_name, content, created_at, parent_id')
      .eq('post_id', postId)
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
    const { data } = await supabase
      .from('blog_posts')
      .select(`
        id, title, slug, excerpt, published_at, reading_time, featured_image, view_count,
        category:blog_categories(id, name, slug)
      `)
      .eq('status', 'published')
      .neq('id', currentId)
      .order('view_count', { ascending: false })
      .limit(6);

    if (data) {
      // Prioritize same category
      const sorted = data.sort((a, b) => {
        if (a.category?.id === categoryId && b.category?.id !== categoryId) return -1;
        if (b.category?.id === categoryId && a.category?.id !== categoryId) return 1;
        return 0;
      });
      setRelatedPosts(sorted.slice(0, 4) as BlogPost[]);
    }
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

    const { data: newComment, error } = await supabase.from('blog_comments').insert({
      post_id: post?.id,
      user_id: user?.id || null,
      author_name: authorName.trim(),
      author_email: authorEmail.trim() || null,
      content: commentContent.trim(),
      status: 'approved'
    }).select('id').single();

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to submit comment. Please try again.',
        variant: 'destructive'
      });
    } else {
      // Send email notification to blog author (admin)
      // In a real app, you'd fetch the blog author's email
      try {
        await supabase.functions.invoke('send-notification', {
          body: {
            type: 'blog_comment',
            to: 'admin@example.com', // Replace with actual author email in production
            customerName: 'Blog Author',
            productName: post?.title || 'Blog Post',
            postTitle: post?.title || 'Blog Post',
            commentAuthor: authorName.trim(),
            commentContent: commentContent.trim().substring(0, 200),
            postUrl: window.location.href,
          }
        });
      } catch (e) {
        // Silently fail - notification is not critical
        console.log('Notification not sent:', e);
      }

      toast({
        title: 'Comment Posted!',
        description: 'Your comment is now visible.'
      });
      setCommentContent('');
      // Refresh comments
      if (post?.id) fetchComments(post.id);
    }
    
    setSubmitting(false);
  };

  const handleShare = useCallback((platform: string) => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(post?.title || '');
    const excerpt = encodeURIComponent(post?.excerpt || '');
    
    const shareUrls: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${title}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
      linkedin: `https://www.linkedin.com/shareArticle?mini=true&url=${url}&title=${title}&summary=${excerpt}`,
      whatsapp: `https://wa.me/?text=${title}%20${url}`,
      telegram: `https://t.me/share/url?url=${url}&text=${title}`,
      reddit: `https://reddit.com/submit?url=${url}&title=${title}`,
      email: `mailto:?subject=${title}&body=${excerpt}%0A%0ARead more: ${url}`,
    };

    if (platform === 'copy') {
      navigator.clipboard.writeText(window.location.href);
      toast({ title: 'Link Copied!', description: 'Blog post link copied to clipboard.' });
    } else if (platform === 'email') {
      window.location.href = shareUrls[platform];
    } else {
      window.open(shareUrls[platform], '_blank', 'width=600,height=500,scrollbars=yes');
    }
  }, [post, toast]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    // Trigger print dialog which can save as PDF
    window.print();
    toast({ 
      title: 'Download Started', 
      description: 'Use "Save as PDF" in the print dialog to download.' 
    });
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    });
  };

  if (loading) {
    return (
      <Layout>
        <div className="fixed top-0 left-0 w-full h-1 bg-muted z-50">
          <div className="h-full bg-primary animate-pulse" style={{ width: '30%' }} />
        </div>
        <section className="py-16">
          <div className="container">
            <div className="max-w-4xl mx-auto space-y-4">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-6 w-3/4" />
            </div>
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
          <p className="text-muted-foreground mb-6">The blog post you're looking for doesn't exist or has been removed.</p>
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
      <SEOHead 
        title={post.meta_title || post.title}
        description={post.meta_description || post.excerpt || `Read ${post.title} by Raihan Raaz`}
        image={post.featured_image || undefined}
        url={`/blog/${post.slug}`}
        type="article"
        publishedTime={post.published_at}
        author="Raihan Raaz"
        keywords={post.category ? [post.category.name, 'Blog', 'Raihan Raaz'] : ['Blog', 'Raihan Raaz']}
      />
      
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1 bg-muted z-50">
        <div 
          className="h-full bg-primary transition-all duration-150" 
          style={{ width: `${readProgress}%` }} 
        />
      </div>

      {/* Hero Section */}
      <section className="relative py-16 md:py-24 bg-gradient-to-b from-muted/50 to-background">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
              <Link to="/" className="hover:text-primary transition-colors">Home</Link>
              <ChevronRight className="h-4 w-4" />
              <Link to="/blog" className="hover:text-primary transition-colors">Blog</Link>
              {post.category && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  <span className="text-foreground">{post.category.name}</span>
                </>
              )}
            </nav>

            {/* Category & Series */}
            <div className="flex flex-wrap gap-2 mb-4">
              {post.category && (
                <Badge variant="default" className="text-xs">{post.category.name}</Badge>
              )}
              {post.series && (
                <Badge variant="outline" className="text-xs">
                  <BookOpen className="h-3 w-3 mr-1" />
                  {post.series.name}
                </Badge>
              )}
            </div>

            {/* Title */}
            <h1 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">{post.title}</h1>
            
            {/* Excerpt */}
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">{post.excerpt}</p>

            {/* Author & Meta */}
            <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
              <AuthorCard author={author} publishedAt={post.published_at} />
              
              <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5 bg-muted/50 px-3 py-1.5 rounded-full">
                  <Clock className="h-4 w-4 text-primary" />
                  {post.reading_time} min read
                </span>
                <span className="flex items-center gap-1.5 bg-muted/50 px-3 py-1.5 rounded-full">
                  <Eye className="h-4 w-4 text-primary" />
                  {realtimeViewCount.toLocaleString()} views
                </span>
                <span className="flex items-center gap-1.5 bg-muted/50 px-3 py-1.5 rounded-full">
                  <MessageCircle className="h-4 w-4 text-primary" />
                  {comments.length} comments
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Action Bar */}
      <section className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border py-3 print:hidden">
        <div className="container">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {/* Mobile TOC */}
              <Sheet open={tocOpen} onOpenChange={setTocOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" className="lg:hidden">
                    <List className="h-4 w-4 mr-2" />
                    Contents
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80">
                  <SheetHeader>
                    <SheetTitle>Table of Contents</SheetTitle>
                  </SheetHeader>
                  <ScrollArea className="h-[calc(100vh-100px)] mt-4">
                    <TableOfContents items={tocItems} activeId={activeHeading} />
                  </ScrollArea>
                </SheetContent>
              </Sheet>
              
              <Button variant="ghost" size="sm" asChild>
                <Link to="/blog">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  All Posts
                </Link>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              {/* Share Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => handleShare('facebook')}>
                    <Facebook className="mr-2 h-4 w-4 text-[#1877F2]" />
                    Facebook
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleShare('twitter')}>
                    <Twitter className="mr-2 h-4 w-4 text-[#1DA1F2]" />
                    Twitter / X
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleShare('linkedin')}>
                    <Linkedin className="mr-2 h-4 w-4 text-[#0A66C2]" />
                    LinkedIn
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleShare('whatsapp')}>
                    <svg className="mr-2 h-4 w-4 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    WhatsApp
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleShare('telegram')}>
                    <svg className="mr-2 h-4 w-4 text-[#0088CC]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                    </svg>
                    Telegram
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleShare('reddit')}>
                    <svg className="mr-2 h-4 w-4 text-[#FF4500]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
                    </svg>
                    Reddit
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleShare('email')}>
                    <Mail className="mr-2 h-4 w-4" />
                    Email
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleShare('copy')}>
                    <LinkIcon className="mr-2 h-4 w-4" />
                    Copy Link
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Download/Print */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleDownloadPDF}>
                    <FileText className="mr-2 h-4 w-4 text-red-500" />
                    Save as PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handlePrint}>
                    <Printer className="mr-2 h-4 w-4" />
                    Print Article
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12">
        <div className="container">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-[1fr_280px] gap-12">
              {/* Article Content */}
              <div className="max-w-4xl">
                {/* Featured Image */}
                {post.featured_image && (
                  <div className="mb-10 rounded-2xl overflow-hidden shadow-lg border border-border">
                    <img 
                      src={post.featured_image} 
                      alt={post.title}
                      className="w-full h-auto"
                    />
                  </div>
                )}

                {/* Article Body */}
                <article className="prose prose-lg max-w-none dark:prose-invert prose-headings:scroll-mt-20">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath, remarkGfm]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code({ node, className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        const isInline = !match;
                        
                        if (isInline) {
                          return (
                            <code className="px-1.5 py-0.5 bg-muted rounded text-sm font-mono text-primary" {...props}>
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
                        if (src && (src.includes('youtube') || src.includes('youtu.be') || src.includes('vimeo'))) {
                          return <VideoEmbed url={src} />;
                        }
                        return <ImageBlock src={src || ''} alt={alt} />;
                      },
                      a({ href, children }) {
                        if (href && (href.includes('youtube') || href.includes('youtu.be') || href.includes('vimeo'))) {
                          return <VideoEmbed url={href} />;
                        }
                        if (href && (href.endsWith('.pdf') || href.endsWith('.zip') || href.endsWith('.rar'))) {
                          return (
                            <a 
                              href={href} 
                              download 
                              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 no-underline font-medium text-sm"
                            >
                              <Download className="h-4 w-4" />
                              {children}
                            </a>
                          );
                        }
                        return (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                            {children}
                          </a>
                        );
                      },
                      p: ({ children, node }) => {
                        // Check if paragraph contains video-embed element
                        const childText = String(children);
                        
                        // Handle video embed marker
                        const videoMarkerMatch = childText.match(/<video-embed url="([^"]+)"><\/video-embed>/);
                        if (videoMarkerMatch) {
                          return <VideoEmbed url={videoMarkerMatch[1]} />;
                        }
                        
                        // Handle old format as fallback
                        const videoMatch = childText.match(/\[VIDEO_EMBED:(https?:\/\/[^\]]+)\]/);
                        if (videoMatch) {
                          return <VideoEmbed url={videoMatch[1]} />;
                        }
                        
                        // Handle HTML content (from our preprocessing)
                        if (typeof children === 'string' && children.includes('<span') || typeof children === 'string' && children.includes('<mark')) {
                          return <p className="text-foreground/90 mb-5 leading-relaxed text-[1.125rem]" dangerouslySetInnerHTML={{ __html: children }} />;
                        }
                        
                        // Check if children array contains HTML strings or video embeds
                        if (Array.isArray(children)) {
                          const hasHtml = children.some(child => 
                            typeof child === 'string' && (child.includes('<span') || child.includes('<mark') || child.includes('<video-embed'))
                          );
                          if (hasHtml) {
                            // Check for video embed in array
                            const combinedText = children.map(child => typeof child === 'string' ? child : '').join('');
                            const videoInArray = combinedText.match(/<video-embed url="([^"]+)"><\/video-embed>/);
                            if (videoInArray) {
                              return <VideoEmbed url={videoInArray[1]} />;
                            }
                            const htmlContent = children.map(child => 
                              typeof child === 'string' ? child : ''
                            ).join('');
                            return <p className="text-foreground/90 mb-5 leading-relaxed text-[1.125rem]" dangerouslySetInnerHTML={{ __html: htmlContent }} />;
                          }
                        }
                        
                        return <p className="text-foreground/90 mb-5 leading-relaxed text-[1.125rem]">{children}</p>;
                      },
                      h1: ({ children }) => {
                        const text = String(children);
                        const id = text.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
                        return <h1 id={id} className="text-3xl font-bold mt-12 mb-6 pb-3 border-b border-border">{children}</h1>;
                      },
                      h2: ({ children }) => {
                        const text = String(children);
                        const id = text.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
                        return <h2 id={id} className="text-2xl font-bold mt-10 mb-4">{children}</h2>;
                      },
                      h3: ({ children }) => {
                        const text = String(children);
                        const id = text.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
                        return <h3 id={id} className="text-xl font-semibold mt-8 mb-3">{children}</h3>;
                      },
                      ul: ({ children }) => <ul className="list-disc ml-6 mb-5 space-y-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal ml-6 mb-5 space-y-2">{children}</ol>,
                      li: ({ children }) => <li className="text-foreground/90 leading-relaxed">{children}</li>,
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-4 border-primary bg-muted/30 pl-6 pr-4 py-4 italic text-foreground/80 my-6 rounded-r-lg">
                          {children}
                        </blockquote>
                      ),
                      table: ({ children }) => (
                        <div className="overflow-x-auto my-6 rounded-lg border border-border">
                          <table className="min-w-full">{children}</table>
                        </div>
                      ),
                      th: ({ children }) => (
                        <th className="bg-muted px-4 py-3 text-left font-semibold border-b border-border">{children}</th>
                      ),
                      td: ({ children }) => (
                        <td className="px-4 py-3 border-b border-border">{children}</td>
                      ),
                      hr: () => <Separator className="my-10" />,
                    }}
                  >
                    {processedContent}
                  </ReactMarkdown>
                </article>

                {/* Attachments */}
                <AttachmentDownload attachments={attachments} />

                {/* Reactions Section */}
                <div className="mt-10 pt-8 border-t border-border">
                  <div className="flex flex-wrap items-center gap-4 mb-6">
                    <span className="text-sm font-medium text-muted-foreground">React to this post:</span>
                    <div className="flex gap-2">
                      {REACTION_TYPES.map((type) => {
                        const reactionData = reactions.find(r => r.reaction_type === type);
                        const count = reactionData?.count || 0;
                        return (
                          <button
                            key={type}
                            onClick={() => handleReaction(type)}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-full border transition-all ${
                              userReaction === type
                                ? 'bg-primary/20 border-primary'
                                : 'bg-muted/50 border-border hover:bg-muted'
                            }`}
                          >
                            <span className="text-lg">{type}</span>
                            {count > 0 && (
                              <span className="text-sm font-medium">{count}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {reactions.reduce((sum, r) => sum + r.count, 0) > 0 && (
                      <span className="text-sm text-muted-foreground ml-auto">
                        {reactions.reduce((sum, r) => sum + r.count, 0)} reaction{reactions.reduce((sum, r) => sum + r.count, 0) !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Tags Section */}
                <div className="mt-6 pt-6 border-t border-border">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-muted-foreground">Topics:</span>
                    {post.category && (
                      <Badge variant="secondary">{post.category.name}</Badge>
                    )}
                    {post.series && (
                      <Badge variant="outline">{post.series.name}</Badge>
                    )}
                  </div>
                </div>

                {/* Author Bio */}
                {author && (
                  <Card className="mt-10 border-border">
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        <Avatar className="h-16 w-16 border-2 border-primary/20">
                          <AvatarImage src={author.avatar_url || ''} alt={author.full_name || 'Author'} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                            {author.full_name?.charAt(0) || 'A'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <h4 className="font-semibold text-lg mb-1">About {author.full_name}</h4>
                          <p className="text-muted-foreground text-sm leading-relaxed">
                            {author.bio || 'No bio available.'}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Sidebar - Desktop TOC */}
              {showTocSidebar && tocItems.length > 0 && (
                <aside className="hidden lg:block">
                  <div className="sticky top-24">
                    <Card className="border-border">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <List className="h-4 w-4 text-primary" />
                            Table of Contents
                          </CardTitle>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 w-6 p-0"
                            onClick={() => setShowTocSidebar(false)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <ScrollArea className="h-[calc(100vh-300px)]">
                          <TableOfContents items={tocItems} activeId={activeHeading} />
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  </div>
                </aside>
              )}
              
              {/* Floating TOC button when hidden - visible on all screen sizes */}
              {!showTocSidebar && tocItems.length > 0 && (
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => setShowTocSidebar(true)}
                  className="fixed bottom-20 right-6 z-50 shadow-lg flex items-center gap-2"
                >
                  <List className="h-4 w-4" />
                  <span className="hidden sm:inline">Show TOC</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Comments Section */}
      <section className="py-16 bg-muted/30 print:hidden">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
              <MessageCircle className="h-6 w-6 text-primary" />
              Discussion ({comments.length})
            </h2>

            {/* Comment Form */}
            <Card className="border-border mb-10">
              <CardHeader>
                <CardTitle className="text-lg">Join the Conversation</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitComment} className="space-y-5">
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
                      <Label htmlFor="email">Email (optional, private)</Label>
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
                    <Label htmlFor="comment">Your Comment *</Label>
                    <Textarea
                      id="comment"
                      value={commentContent}
                      onChange={(e) => setCommentContent(e.target.value)}
                      placeholder="Share your thoughts, questions, or feedback..."
                      rows={5}
                      required
                    />
                  </div>
                  <div className="flex items-center justify-end">
                    <Button type="submit" disabled={submitting}>
                      <Send className="mr-2 h-4 w-4" />
                      {submitting ? 'Posting...' : 'Post Comment'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Comments List */}
            {comments.length > 0 ? (
              <div className="space-y-6">
                {comments.map(comment => (
                  <Card key={comment.id} className="border-border">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary font-medium">
                            {comment.author_name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold">{comment.author_name}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(comment.created_at)}
                            </span>
                          </div>
                          <p className="text-foreground/90 leading-relaxed">{comment.content}</p>
                          
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="mt-5 pl-4 border-l-2 border-border space-y-4">
                              {comment.replies.map(reply => (
                                <div key={reply.id} className="flex items-start gap-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                                      {reply.author_name.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-medium text-sm">{reply.author_name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {formatDate(reply.created_at)}
                                      </span>
                                    </div>
                                    <p className="text-sm text-foreground/90">{reply.content}</p>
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
              <div className="text-center py-12 bg-background rounded-xl border border-border">
                <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No comments yet. Be the first to share your thoughts!</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AI Insights Section */}
      <section className="py-12 bg-muted/30 print:hidden">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <AIInsights
              type="blog"
              title={post.title}
              description={post.excerpt || ''}
              content={post.content}
              extraContext={`Category: ${post.category?.name || 'Uncategorized'}, Reading Time: ${post.reading_time} min, Views: ${realtimeViewCount || post.view_count}, Published: ${post.published_at}`}
            />
          </div>
        </div>
      </section>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="py-16 print:hidden">
          <div className="container">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold">You Might Also Like</h2>
                <Button variant="outline" asChild>
                  <Link to="/blog">
                    View All Posts
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedPosts.map(related => (
                  <RelatedPostCard key={related.id} post={related} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Print Styles */}
      <style>{`
        @media print {
          body { 
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </Layout>
  );
}
