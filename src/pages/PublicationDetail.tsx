import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, ExternalLink, FileText, Copy, Check, Users, BookOpen, Calendar, Quote } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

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

const typeLabels: Record<string, string> = {
  journal: 'Journal Article',
  conference: 'Conference Paper',
  book_chapter: 'Book Chapter',
  thesis: 'Thesis',
  preprint: 'Preprint',
};

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
  'July', 'August', 'September', 'October', 'November', 'December'];

export default function PublicationDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [publication, setPublication] = useState<Publication | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);

  useEffect(() => {
    if (slug) {
      fetchPublication();
    }
  }, [slug]);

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
            
            {/* Authors */}
            <div className="flex items-start gap-3 mb-8">
              <Users className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-lg text-muted-foreground">
                {publication.authors.join(', ')}
              </p>
            </div>
            
            {/* Meta Info */}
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
            
            {/* Action Buttons */}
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
