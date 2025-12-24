import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, ExternalLink, FileText, Copy, Check, Users, BookOpen, Calendar, Quote, MessageCircle, Send } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import SEOHead from '@/components/SEOHead';

interface Publication {
  id: string;
  title: string;
  slug: string;
  authors: string[];
  abstract: string;
  publication_type: string;
  journal_name: string | null;
  conference_name: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  year: number;
  month: number | null;
  doi: string | null;
  pdf_url: string | null;
  external_url: string | null;
  keywords: string[];
  citation_count: number;
  is_featured: boolean;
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

const typeLabels: Record<string, string> = {
  journal: 'Journal Article',
  conference: 'Conference Paper',
  book_chapter: 'Book Chapter',
  thesis: 'Thesis',
  preprint: 'Preprint',
};

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
  'July', 'August', 'September', 'October', 'November', 'December'];

const REACTION_TYPES = [
  { type: 'like', emoji: '👍' },
  { type: 'love', emoji: '❤️' },
  { type: 'celebrate', emoji: '🎉' },
  { type: 'wow', emoji: '😮' },
  { type: 'insightful', emoji: '💡' },
];

export default function PublicationDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [publication, setPublication] = useState<Publication | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reactions, setReactions] = useState<ReactionCount>({});
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (slug) {
      fetchPublication();
    }
  }, [slug]);

  useEffect(() => {
    if (publication?.id) {
      fetchComments();
      fetchReactions();
      
      // Set up realtime subscription
      const channel = supabase
        .channel(`publication-reactions-${publication.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'publication_reactions',
            filter: `publication_id=eq.${publication.id}`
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
            table: 'publication_comments',
            filter: `publication_id=eq.${publication.id}`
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
  }, [publication?.id]);

  const fetchPublication = async () => {
    const { data, error } = await supabase
      .from('publications')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && data) {
      setPublication(data);
    }
    setLoading(false);
  };

  const fetchComments = async () => {
    if (!publication?.id) return;
    
    const { data } = await supabase
      .from('publication_comments')
      .select('*')
      .eq('publication_id', publication.id)
      .order('created_at', { ascending: false });

    if (data) {
      setComments(data);
    }
  };

  const fetchReactions = async () => {
    if (!publication?.id) return;

    const { data } = await supabase
      .from('publication_reactions')
      .select('reaction_type')
      .eq('publication_id', publication.id);

    if (data) {
      const counts: ReactionCount = {};
      data.forEach(r => {
        counts[r.reaction_type] = (counts[r.reaction_type] || 0) + 1;
      });
      setReactions(counts);
    }

    const storedReaction = localStorage.getItem(`publication_reaction_${publication.id}`);
    setUserReaction(storedReaction);
  };

  const handleReaction = async (reactionType: string) => {
    if (!publication?.id) return;

    const anonymousUserId = localStorage.getItem('anonymous_user_id') || crypto.randomUUID();
    localStorage.setItem('anonymous_user_id', anonymousUserId);

    const previousReaction = userReaction;

    if (userReaction === reactionType) {
      // Remove reaction - optimistic update
      setUserReaction(null);
      localStorage.removeItem(`publication_reaction_${publication.id}`);
      setReactions(prev => {
        const updated = { ...prev };
        if (updated[reactionType]) updated[reactionType] = Math.max(0, updated[reactionType] - 1);
        return updated;
      });

      await supabase
        .from('publication_reactions')
        .delete()
        .eq('publication_id', publication.id)
        .eq('user_id', anonymousUserId);
    } else {
      // Add/change reaction - optimistic update
      setUserReaction(reactionType);
      localStorage.setItem(`publication_reaction_${publication.id}`, reactionType);
      setReactions(prev => {
        const updated = { ...prev };
        updated[reactionType] = (updated[reactionType] || 0) + 1;
        if (previousReaction && updated[previousReaction]) {
          updated[previousReaction] = Math.max(0, updated[previousReaction] - 1);
        }
        return updated;
      });

      if (previousReaction) {
        await supabase
          .from('publication_reactions')
          .delete()
          .eq('publication_id', publication.id)
          .eq('user_id', anonymousUserId);
      }

      await supabase
        .from('publication_reactions')
        .insert({
          publication_id: publication.id,
          user_id: anonymousUserId,
          reaction_type: reactionType
        });
    }

    // Refresh from DB
    fetchReactions();
  };

  const handleSubmitComment = async () => {
    if (!publication?.id || !newComment.trim() || !authorName.trim()) {
      toast({
        title: 'Please fill all fields',
        description: 'Name and comment are required',
        variant: 'destructive'
      });
      return;
    }

    setSubmittingComment(true);

    const { error } = await supabase
      .from('publication_comments')
      .insert({
        publication_id: publication.id,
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

  const generateAPACitation = (pub: Publication) => {
    const authorsFormatted = pub.authors.map((author, i) => {
      const parts = author.split(' ');
      const lastName = parts[parts.length - 1];
      const initials = parts.slice(0, -1).map(n => n[0] + '.').join(' ');
      return i === pub.authors.length - 1 && pub.authors.length > 1 
        ? `& ${lastName}, ${initials}`
        : `${lastName}, ${initials}`;
    }).join(', ');

    let citation = `${authorsFormatted} (${pub.year}). ${pub.title}. `;
    
    if (pub.journal_name) {
      citation += `*${pub.journal_name}*`;
      if (pub.volume) citation += `, *${pub.volume}*`;
      if (pub.issue) citation += `(${pub.issue})`;
      if (pub.pages) citation += `, ${pub.pages}`;
      citation += '.';
    } else if (pub.conference_name) {
      citation += `In *${pub.conference_name}*`;
      if (pub.pages) citation += ` (pp. ${pub.pages})`;
      citation += '.';
    }

    if (pub.doi) citation += ` https://doi.org/${pub.doi}`;
    return citation;
  };

  const generateMLACitation = (pub: Publication) => {
    const authorsFormatted = pub.authors.length === 1 
      ? pub.authors[0]
      : pub.authors.length === 2
        ? `${pub.authors[0]} and ${pub.authors[1]}`
        : `${pub.authors[0]}, et al.`;

    let citation = `${authorsFormatted}. "${pub.title}." `;
    
    if (pub.journal_name) {
      citation += `*${pub.journal_name}*`;
      if (pub.volume) citation += `, vol. ${pub.volume}`;
      if (pub.issue) citation += `, no. ${pub.issue}`;
      citation += `, ${pub.year}`;
      if (pub.pages) citation += `, pp. ${pub.pages}`;
      citation += '.';
    } else if (pub.conference_name) {
      citation += `*${pub.conference_name}*, ${pub.year}`;
      if (pub.pages) citation += `, pp. ${pub.pages}`;
      citation += '.';
    }

    if (pub.doi) citation += ` doi:${pub.doi}.`;
    return citation;
  };

  const generateIEEECitation = (pub: Publication) => {
    const authorsFormatted = pub.authors.map(author => {
      const parts = author.split(' ');
      const lastName = parts[parts.length - 1];
      const initials = parts.slice(0, -1).map(n => n[0] + '.').join(' ');
      return `${initials} ${lastName}`;
    }).join(', ');

    let citation = `${authorsFormatted}, "${pub.title}," `;
    
    if (pub.journal_name) {
      citation += `*${pub.journal_name}*`;
      if (pub.volume) citation += `, vol. ${pub.volume}`;
      if (pub.issue) citation += `, no. ${pub.issue}`;
      if (pub.pages) citation += `, pp. ${pub.pages}`;
      if (pub.month) citation += `, ${monthNames[pub.month - 1]}`;
      citation += ` ${pub.year}.`;
    } else if (pub.conference_name) {
      citation += `in *${pub.conference_name}*`;
      citation += `, ${pub.year}`;
      if (pub.pages) citation += `, pp. ${pub.pages}`;
      citation += '.';
    }

    if (pub.doi) citation += ` doi: ${pub.doi}.`;
    return citation;
  };

  const generateBibTeX = (pub: Publication) => {
    const key = pub.slug.replace(/-/g, '_');
    const authors = pub.authors.join(' and ');
    
    let bibtex = pub.journal_name 
      ? `@article{${key},\n`
      : `@inproceedings{${key},\n`;
    
    bibtex += `  author = {${authors}},\n`;
    bibtex += `  title = {${pub.title}},\n`;
    bibtex += `  year = {${pub.year}},\n`;
    
    if (pub.journal_name) {
      bibtex += `  journal = {${pub.journal_name}},\n`;
      if (pub.volume) bibtex += `  volume = {${pub.volume}},\n`;
      if (pub.issue) bibtex += `  number = {${pub.issue}},\n`;
    } else if (pub.conference_name) {
      bibtex += `  booktitle = {${pub.conference_name}},\n`;
    }
    
    if (pub.pages) bibtex += `  pages = {${pub.pages}},\n`;
    if (pub.doi) bibtex += `  doi = {${pub.doi}},\n`;
    
    bibtex = bibtex.slice(0, -2) + '\n}';
    return bibtex;
  };

  const copyToClipboard = async (text: string, format: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedFormat(format);
    toast({ title: 'Copied to clipboard', description: `${format} citation copied` });
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  const totalReactions = Object.values(reactions).reduce((sum, count) => sum + count, 0);

  if (loading) {
    return (
      <Layout>
        <section className="py-20 bg-background">
          <div className="container">
            <Skeleton className="h-10 w-3/4 max-w-xl mx-auto" />
          </div>
        </section>
      </Layout>
    );
  }

  if (!publication) {
    return (
      <Layout>
        <div className="container py-24 text-center">
          <h1 className="text-2xl font-bold mb-4">Publication Not Found</h1>
          <Button asChild>
            <Link to="/publications">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Publications
            </Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead 
        title={publication.title}
        description={publication.abstract || `Research publication: ${publication.title} by ${publication.authors.join(', ')}`}
        url={`/publications/${publication.slug}`}
        type="article"
        publishedTime={`${publication.year}-${publication.month ? String(publication.month).padStart(2, '0') : '01'}-01`}
        author={publication.authors.join(', ')}
        keywords={publication.keywords || ['Publication', 'Research', 'Raihan Raaz']}
      />
      
      {/* Hero */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <Button asChild variant="ghost" size="sm" className="mb-8">
              <Link to="/publications">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Publications
              </Link>
            </Button>
            
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
              {typeLabels[publication.publication_type]}
            </Badge>
            
            <h1 className="text-3xl md:text-4xl font-bold font-serif mb-6 leading-tight">
              {publication.title}
            </h1>
            
            <div className="flex items-start gap-3 mb-8">
              <Users className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-lg text-muted-foreground">
                {publication.authors.join(', ')}
              </p>
            </div>
            
            <div className="flex flex-wrap gap-4 items-center text-sm text-muted-foreground mb-8">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                <span className="font-medium">
                  {publication.journal_name || publication.conference_name}
                </span>
              </div>
              {publication.volume && (
                <span>Vol. {publication.volume}{publication.issue && `(${publication.issue})`}</span>
              )}
              {publication.pages && (
                <span>pp. {publication.pages}</span>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>
                  {publication.month && `${monthNames[publication.month - 1]} `}{publication.year}
                </span>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              {publication.doi && (
                <Button asChild variant="outline" className="gap-2">
                  <a href={`https://doi.org/${publication.doi}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    View on DOI
                  </a>
                </Button>
              )}
              {publication.pdf_url && (
                <Button asChild className="gap-2">
                  <a href={publication.pdf_url} target="_blank" rel="noopener noreferrer">
                    <FileText className="h-4 w-4" />
                    Download PDF
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12 bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Abstract */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Quote className="h-5 w-5 text-primary" />
                    Abstract
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">{publication.abstract}</p>
                </CardContent>
              </Card>

              {/* Citations */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle>Cite This Paper</CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="apa" className="w-full">
                    <TabsList className="grid grid-cols-4 w-full mb-4">
                      <TabsTrigger value="apa">APA</TabsTrigger>
                      <TabsTrigger value="mla">MLA</TabsTrigger>
                      <TabsTrigger value="ieee">IEEE</TabsTrigger>
                      <TabsTrigger value="bibtex">BibTeX</TabsTrigger>
                    </TabsList>

                    {['apa', 'mla', 'ieee', 'bibtex'].map(format => {
                      const citation = format === 'apa' ? generateAPACitation(publication)
                        : format === 'mla' ? generateMLACitation(publication)
                        : format === 'ieee' ? generateIEEECitation(publication)
                        : generateBibTeX(publication);
                      
                      return (
                        <TabsContent key={format} value={format}>
                          <div className="relative">
                            <pre className={`p-4 bg-muted rounded-lg text-sm overflow-x-auto ${format === 'bibtex' ? 'whitespace-pre' : 'whitespace-pre-wrap'}`}>
                              {citation}
                            </pre>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="absolute top-2 right-2"
                              onClick={() => copyToClipboard(citation, format.toUpperCase())}
                            >
                              {copiedFormat === format.toUpperCase() ? (
                                <Check className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </TabsContent>
                      );
                    })}
                  </Tabs>
                </CardContent>
              </Card>

              {/* Reactions Section */}
              <Card className="border-border">
                <CardContent className="pt-6">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-sm text-muted-foreground">React to this publication:</span>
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
                </CardContent>
              </Card>

              {/* Comments Section */}
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    Discussion ({comments.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Comment Form */}
                  <div className="space-y-4 pb-6 border-b border-border">
                    <Input
                      placeholder="Your name"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                    />
                    <Textarea
                      placeholder="Share your thoughts or ask a question about this publication..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      rows={3}
                    />
                    <div className="flex items-center justify-end">
                      <Button 
                        onClick={handleSubmitComment} 
                        disabled={submittingComment || !newComment.trim() || !authorName.trim()}
                        className="gap-2"
                      >
                        <Send className="h-4 w-4" />
                        {submittingComment ? 'Posting...' : 'Post Comment'}
                      </Button>
                    </div>
                  </div>

                  {/* Comments List */}
                  <div className="space-y-4">
                    {comments.length === 0 ? (
                      <p className="text-center text-muted-foreground py-4">
                        No comments yet. Be the first to start a discussion!
                      </p>
                    ) : (
                      comments.map((comment) => (
                        <div key={comment.id} className="flex items-start gap-3 pb-4 border-b border-border last:border-0">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold shrink-0">
                            {comment.author_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium">{comment.author_name}</span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(comment.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-sm">{comment.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Metrics */}
              <Card className="border-border">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-primary font-serif">{publication.citation_count}</div>
                    <div className="text-sm text-muted-foreground mt-1">Citations</div>
                  </div>
                </CardContent>
              </Card>

              {/* Keywords */}
              {publication.keywords?.length > 0 && (
                <Card className="border-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm uppercase tracking-wide text-muted-foreground">Keywords</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {publication.keywords.map(keyword => (
                        <Badge key={keyword} variant="secondary">{keyword}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* DOI Card */}
              {publication.doi && (
                <Card className="border-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm uppercase tracking-wide text-muted-foreground">DOI</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <a 
                      href={`https://doi.org/${publication.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline break-all"
                    >
                      {publication.doi}
                    </a>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
