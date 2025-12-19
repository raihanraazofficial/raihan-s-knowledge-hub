import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, ExternalLink, FileText, Copy, Check, Users, BookOpen, Calendar } from 'lucide-react';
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
        <section className="hero-gradient text-primary-foreground py-16">
          <div className="container">
            <Skeleton className="h-10 w-3/4 max-w-xl mx-auto bg-primary-foreground/20" />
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
      <section className="hero-gradient text-primary-foreground py-16 md:py-20">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <Button asChild variant="ghost" size="sm" className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10 mb-6">
              <Link to="/publications">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Publications
              </Link>
            </Button>
            <Badge variant="secondary" className="mb-4">
              {typeLabels[publication.publication_type]}
            </Badge>
            <h1 className="text-2xl md:text-4xl font-bold mb-4">{publication.title}</h1>
            <div className="flex items-center gap-2 text-primary-foreground/90">
              <Users className="h-5 w-5" />
              <span>{publication.authors.join(', ')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Meta Info */}
      <section className="py-6 border-b border-border bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto flex flex-wrap gap-6 items-center text-sm">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <span className="font-medium">
                {publication.journal_name || publication.conference_name}
              </span>
            </div>
            {publication.volume && (
              <span className="text-muted-foreground">
                Vol. {publication.volume}{publication.issue && `(${publication.issue})`}
              </span>
            )}
            {publication.pages && (
              <span className="text-muted-foreground">pp. {publication.pages}</span>
            )}
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span>
                {publication.month && `${monthNames[publication.month - 1]} `}{publication.year}
              </span>
            </div>
            <div className="flex gap-2 ml-auto">
              {publication.doi && (
                <Button asChild variant="outline" size="sm">
                  <a href={`https://doi.org/${publication.doi}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    DOI
                  </a>
                </Button>
              )}
              {publication.pdf_url && (
                <Button asChild size="sm">
                  <a href={publication.pdf_url} target="_blank" rel="noopener noreferrer">
                    <FileText className="mr-2 h-4 w-4" />
                    Download PDF
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="container">
          <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="md:col-span-2 space-y-8">
              {/* Abstract */}
              <div>
                <h2 className="text-xl font-bold mb-4">Abstract</h2>
                <p className="text-muted-foreground leading-relaxed">{publication.abstract}</p>
              </div>

              {/* Citations */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>Cite This Paper</CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="apa" className="w-full">
                    <TabsList className="grid grid-cols-4 w-full">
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
                            <pre className={`p-4 bg-muted rounded-md text-sm overflow-x-auto ${format === 'bibtex' ? 'whitespace-pre' : 'whitespace-pre-wrap'}`}>
                              {citation}
                            </pre>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="absolute top-2 right-2"
                              onClick={() => copyToClipboard(citation, format.toUpperCase())}
                            >
                              {copiedFormat === format.toUpperCase() ? (
                                <Check className="h-4 w-4" />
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
              {/* Keywords */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="text-base">Keywords</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {publication.keywords?.map(keyword => (
                      <Badge key={keyword} variant="secondary">{keyword}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Metrics */}
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="text-base">Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">{publication.citation_count}</div>
                    <div className="text-sm text-muted-foreground">Citations</div>
                  </div>
                </CardContent>
              </Card>

              {/* DOI Card */}
              {publication.doi && (
                <Card className="shadow-card">
                  <CardHeader>
                    <CardTitle className="text-base">DOI</CardTitle>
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