import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Calendar, ExternalLink, Github, Clock, ArrowRight, MessageCircle, Send } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import SEOHead from '@/components/SEOHead';

interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  tags: string[];
  category: string;
  status: string;
  is_featured: boolean;
  start_date: string | null;
  end_date: string | null;
  external_link: string | null;
  github_link: string | null;
  featured_image: string | null;
  created_at: string;
}

interface Comment {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
  parent_id: string | null;
  status: string;
}

interface ReactionCount {
  [key: string]: number;
}

const REACTION_TYPES = [
  { type: 'like', emoji: '👍' },
  { type: 'love', emoji: '❤️' },
  { type: 'celebrate', emoji: '🎉' },
  { type: 'wow', emoji: '😮' },
  { type: 'sad', emoji: '😢' },
];

export default function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProjects, setRelatedProjects] = useState<Project[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reactions, setReactions] = useState<ReactionCount>({});
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (slug) {
      fetchProject();
    }
  }, [slug]);

  useEffect(() => {
    if (project?.id) {
      fetchComments();
      fetchReactions();
      
      // Set up realtime subscription for reactions
      const channel = supabase
        .channel(`project-reactions-${project.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'project_reactions',
            filter: `project_id=eq.${project.id}`
          },
          () => {
            fetchReactions();
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'project_comments',
            filter: `project_id=eq.${project.id}`
          },
          () => {
            fetchComments();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [project?.id]);

  const fetchProject = async () => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && data) {
      setProject(data);
      fetchRelatedProjects(data.category, data.id);
    }
    setLoading(false);
  };

  const fetchRelatedProjects = async (category: string, currentId: string) => {
    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('category', category)
      .neq('id', currentId)
      .limit(3);

    if (data) {
      setRelatedProjects(data);
    }
  };

  const fetchComments = async () => {
    if (!project?.id) return;
    
    const { data } = await supabase
      .from('project_comments')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: false });

    if (data) {
      setComments(data);
    }
  };

  const fetchReactions = async () => {
    if (!project?.id) return;

    const { data } = await supabase
      .from('project_reactions')
      .select('reaction_type')
      .eq('project_id', project.id);

    if (data) {
      const counts: ReactionCount = {};
      data.forEach(r => {
        counts[r.reaction_type] = (counts[r.reaction_type] || 0) + 1;
      });
      setReactions(counts);
    }

    // Check user's reaction from localStorage
    const storedReaction = localStorage.getItem(`project_reaction_${project.id}`);
    setUserReaction(storedReaction);
  };

  const handleReaction = async (reactionType: string) => {
    if (!project?.id) return;

    const anonymousUserId = localStorage.getItem('anonymous_user_id') || crypto.randomUUID();
    localStorage.setItem('anonymous_user_id', anonymousUserId);

    const previousReaction = userReaction;

    if (userReaction === reactionType) {
      // Remove reaction - optimistic update
      setUserReaction(null);
      localStorage.removeItem(`project_reaction_${project.id}`);
      setReactions(prev => {
        const updated = { ...prev };
        if (updated[reactionType]) updated[reactionType] = Math.max(0, updated[reactionType] - 1);
        return updated;
      });

      await supabase
        .from('project_reactions')
        .delete()
        .eq('project_id', project.id)
        .eq('user_id', anonymousUserId);
    } else {
      // Add/change reaction - optimistic update
      setUserReaction(reactionType);
      localStorage.setItem(`project_reaction_${project.id}`, reactionType);
      setReactions(prev => {
        const updated = { ...prev };
        updated[reactionType] = (updated[reactionType] || 0) + 1;
        if (previousReaction && updated[previousReaction]) {
          updated[previousReaction] = Math.max(0, updated[previousReaction] - 1);
        }
        return updated;
      });

      // Remove existing reaction first
      if (previousReaction) {
        await supabase
          .from('project_reactions')
          .delete()
          .eq('project_id', project.id)
          .eq('user_id', anonymousUserId);
      }

      // Add new reaction
      await supabase
        .from('project_reactions')
        .insert({
          project_id: project.id,
          user_id: anonymousUserId,
          reaction_type: reactionType
        });
    }

    // Refresh from DB
    fetchReactions();
  };

  const handleSubmitComment = async () => {
    if (!project?.id || !newComment.trim() || !authorName.trim()) {
      toast({
        title: 'Please fill all fields',
        description: 'Name and comment are required',
        variant: 'destructive'
      });
      return;
    }

    setSubmittingComment(true);

    const { error } = await supabase
      .from('project_comments')
      .insert({
        project_id: project.id,
        author_name: authorName,
        content: newComment,
        status: 'approved'
      });

    setSubmittingComment(false);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to submit comment',
        variant: 'destructive'
      });
    } else {
      toast({
        title: 'Comment posted!',
        description: 'Your comment is now visible.'
      });
      setNewComment('');
      setAuthorName('');
      fetchComments();
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return 'Present';
    return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const calculateDuration = (start: string | null, end: string | null) => {
    if (!start) return '';
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date();
    const months = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    if (months < 12) return `${months} month${months !== 1 ? 's' : ''}`;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    if (remainingMonths === 0) return `${years} year${years !== 1 ? 's' : ''}`;
    return `${years} year${years !== 1 ? 's' : ''}, ${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
  };

  const defaultImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&h=600&fit=crop';

  const totalReactions = Object.values(reactions).reduce((sum, count) => sum + count, 0);

  if (loading) {
    return (
      <Layout>
        <section className="relative h-[50vh] min-h-[400px]">
          <Skeleton className="absolute inset-0" />
        </section>
        <div className="container py-12">
          <div className="max-w-4xl mx-auto space-y-6">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!project) {
    return (
      <Layout>
        <div className="container py-24 text-center">
          <h1 className="text-2xl font-bold mb-4">Project Not Found</h1>
          <p className="text-muted-foreground mb-6">The project you're looking for doesn't exist.</p>
          <Button asChild>
            <Link to="/projects">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Projects
            </Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead 
        title={project.title}
        description={project.description || `View ${project.title} project by Raihan Raaz`}
        image={project.featured_image || undefined}
        url={`/projects/${project.slug}`}
        keywords={project.tags || ['Project', 'Research', 'Raihan Raaz']}
      />
      
      {/* Hero with Image */}
      <section className="relative h-[50vh] min-h-[400px] overflow-hidden">
        <div className="absolute inset-0">
          <img 
            src={project.featured_image || defaultImage}
            alt={project.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-slate-900/40" />
        </div>
        
        <div className="container relative h-full flex flex-col justify-end pb-12">
          <Button asChild variant="ghost" size="sm" className="text-white/80 hover:text-white hover:bg-white/10 mb-6 w-fit">
            <Link to="/projects">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Projects
            </Link>
          </Button>
          
          <div className="flex flex-wrap gap-2 mb-4">
            <Badge className={`border-0 ${project.status === 'ongoing' ? 'bg-green-500 text-white' : 'bg-amber-500 text-slate-900'}`}>
              {project.status === 'ongoing' ? 'Ongoing' : 'Completed'}
            </Badge>
            {project.category && (
              <Badge variant="secondary" className="bg-white/10 text-white border-0">
                {project.category}
              </Badge>
            )}
            {project.is_featured && (
              <Badge className="bg-primary text-primary-foreground border-0">Featured</Badge>
            )}
          </div>
          
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 max-w-4xl font-serif">
            {project.title}
          </h1>
          <p className="text-xl text-slate-300 max-w-3xl">{project.description}</p>
        </div>
      </section>

      {/* Project Info Bar */}
      <section className="py-6 border-b border-border bg-muted/50">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap gap-6 items-center text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">
                  {formatDate(project.start_date)} - {formatDate(project.end_date)}
                </span>
              </div>
              {project.start_date && (
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-muted-foreground">
                    {calculateDuration(project.start_date, project.end_date)}
                  </span>
                </div>
              )}
              <div className="flex gap-3 ml-auto">
                {project.github_link && (
                  <Button asChild variant="outline" size="sm" className="gap-2">
                    <a href={project.github_link} target="_blank" rel="noopener noreferrer">
                      <Github className="h-4 w-4" />
                      View Code
                    </a>
                  </Button>
                )}
                {project.external_link && (
                  <Button asChild size="sm" className="gap-2">
                    <a href={project.external_link} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      Live Demo
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="grid lg:grid-cols-4 gap-12">
              {/* Main Content */}
              <div className="lg:col-span-3">
                <div className="prose prose-lg max-w-none">
                  {project.content?.split('\n\n').map((paragraph, index) => (
                    <p key={index} className="text-muted-foreground mb-6 whitespace-pre-line leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {/* Reactions Section */}
                <div className="mt-12 pt-8 border-t border-border">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-sm text-muted-foreground">React to this project:</span>
                    <div className="flex gap-2">
                      {REACTION_TYPES.map(({ type, emoji }) => (
                        <button
                          key={type}
                          onClick={() => handleReaction(type)}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-full border transition-all ${
                            userReaction === type
                              ? 'bg-primary/20 border-primary'
                              : 'bg-muted/50 border-border hover:bg-muted'
                          }`}
                        >
                          <span className="text-lg">{emoji}</span>
                          {reactions[type] > 0 && (
                            <span className="text-sm font-medium">{reactions[type]}</span>
                          )}
                        </button>
                      ))}
                    </div>
                    {totalReactions > 0 && (
                      <span className="text-sm text-muted-foreground ml-auto">
                        {totalReactions} reaction{totalReactions !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Comments Section */}
                <div className="mt-12 pt-8 border-t border-border">
                  <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    Comments ({comments.length})
                  </h3>

                  {/* Comment Form */}
                  <Card className="mb-8">
                    <CardContent className="pt-6 space-y-4">
                      <Input
                        placeholder="Your name"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                      />
                      <Textarea
                        placeholder="Share your thoughts about this project..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        rows={3}
                      />
                      <Button 
                        onClick={handleSubmitComment} 
                        disabled={submittingComment || !newComment.trim() || !authorName.trim()}
                        className="gap-2"
                      >
                        <Send className="h-4 w-4" />
                        {submittingComment ? 'Posting...' : 'Post Comment'}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Comments List */}
                  <div className="space-y-4">
                    {comments.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">
                        No comments yet. Be the first to share your thoughts!
                      </p>
                    ) : (
                      comments.map((comment) => (
                        <Card key={comment.id}>
                          <CardContent className="pt-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                                {comment.author_name.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium">{comment.author_name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(comment.created_at).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="text-muted-foreground">{comment.content}</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="lg:col-span-1">
                <div className="sticky top-24 space-y-6">
                  <Card className="border-border">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold mb-4 text-sm uppercase tracking-wide text-muted-foreground">Technologies</h3>
                      <div className="flex flex-wrap gap-2">
                        {project.tags?.map(tag => (
                          <Badge key={tag} variant="secondary">{tag}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="border-border">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold mb-4 text-sm uppercase tracking-wide text-muted-foreground">Quick Links</h3>
                      <div className="space-y-2">
                        {project.github_link && (
                          <a 
                            href={project.github_link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                          >
                            <Github className="h-4 w-4" />
                            GitHub Repository
                          </a>
                        )}
                        {project.external_link && (
                          <a 
                            href={project.external_link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                          >
                            <ExternalLink className="h-4 w-4" />
                            Live Demo
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <section className="py-16 bg-muted/30">
          <div className="container">
            <div className="max-w-6xl mx-auto">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-8 h-0.5 bg-amber-500" />
                <h2 className="text-2xl font-bold font-serif">Related Projects</h2>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {relatedProjects.map(related => (
                  <Link 
                    key={related.id} 
                    to={`/projects/${related.slug}`}
                    className="group relative block overflow-hidden rounded-2xl bg-slate-800 h-[280px]"
                  >
                    <div className="absolute inset-0">
                      <img 
                        src={related.featured_image || defaultImage}
                        alt={related.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/70 to-transparent" />
                    </div>
                    <div className="relative flex flex-col justify-end p-6 h-full">
                      <h3 className="font-semibold text-white mb-2 line-clamp-2 group-hover:text-amber-300 transition-colors">
                        {related.title}
                      </h3>
                      <p className="text-sm text-slate-300 line-clamp-2">{related.description}</p>
                      <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ArrowRight className="h-5 w-5 text-amber-400" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}
