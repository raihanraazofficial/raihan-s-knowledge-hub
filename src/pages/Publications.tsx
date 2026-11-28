import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Search, FileText, ExternalLink, BookOpen, Users, Calendar, Quote, ArrowRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import SEOHead from '@/components/SEOHead';
import { useScholarData, mergeWithScholar, MergedPublication } from '@/lib/scholar';
import { TiltCard } from '@/components/three/TiltCard';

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

// Publication Card Component
const PublicationCard = ({ pub }: { pub: MergedPublication }) => {
  const titleHref = pub.external ? pub.scholar_url : undefined;
  const formatAuthors = (authors: string[]) => {
    if (authors.length <= 3) return authors.join(', ');
    return `${authors.slice(0, 3).join(', ')}, et al.`;
  };

  const getVenueInfo = () => {
    if (pub.journal_name) {
      let venue = pub.journal_name;
      if (pub.volume) venue += `, Vol. ${pub.volume}`;
      if (pub.issue) venue += `(${pub.issue})`;
      if (pub.pages) venue += `, pp. ${pub.pages}`;
      return venue;
    }
    if (pub.conference_name) {
      return pub.conference_name;
    }
    return '';
  };

  return (
    <TiltCard max={4} className="group p-6 rounded-2xl border border-border bg-card hover:border-amber-500/40 hover:shadow-2xl hover:shadow-amber-500/10 transition-shadow duration-300">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs shrink-0">
            {typeLabels[pub.publication_type] || 'Publication'}
          </Badge>
          {pub.status === 'accepted' && (
            <Badge className="text-xs shrink-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/15">
              Accepted
            </Badge>
          )}
          <span className="text-sm text-muted-foreground">{pub.year}</span>
        </div>
        {pub.is_featured && (
          <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-0 shrink-0">Featured</Badge>
        )}
      </div>
      
      {/* Title */}
      {titleHref ? (
        <a
          href={titleHref}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-lg font-semibold mb-2 hover:text-primary transition-colors group-hover:text-primary"
        >
          {pub.title}
        </a>
      ) : (
        <Link 
          to={`/publications/${pub.slug}`}
          className="block text-lg font-semibold mb-2 hover:text-primary transition-colors group-hover:text-primary"
        >
          {pub.title}
        </Link>
      )}
      
      {/* Authors */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
        <Users className="h-4 w-4 shrink-0" />
        <span className="line-clamp-1">{formatAuthors(pub.authors)}</span>
      </div>

      {/* Venue */}
      {getVenueInfo() && (
        <p className="text-sm text-muted-foreground italic mb-3 line-clamp-1">
          {getVenueInfo()}
        </p>
      )}

      {/* Keywords */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {pub.keywords?.slice(0, 3).map(keyword => (
          <Badge key={keyword} variant="secondary" className="text-xs">
            {keyword}
          </Badge>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          {!pub.external && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/publications/${pub.slug}`}>
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Details
              </Link>
            </Button>
          )}
          {pub.scholar_url && (
            <Button asChild variant={pub.external ? 'outline' : 'ghost'} size="sm">
              <a href={pub.scholar_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                Google Scholar
              </a>
            </Button>
          )}
          {pub.doi && (
            <Button asChild variant="ghost" size="sm">
              <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                DOI
              </a>
            </Button>
          )}
          {pub.pdf_url && (
            <Button asChild variant="ghost" size="sm">
              <a href={pub.pdf_url} target="_blank" rel="noopener noreferrer">
                PDF
              </a>
            </Button>
          )}
        </div>
        {pub.citation_count > 0 && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Quote className="h-3 w-3" />
            {pub.citation_count} citations
          </span>
        )}
      </div>
    </TiltCard>
  );
};

export default function Publications() {
  const [dbPublications, setPublications] = useState<Publication[]>([]);
  const { data: scholar, isLoading: scholarLoading } = useScholarData();
  const publications = useMemo(() => mergeWithScholar(dbPublications, scholar), [dbPublications, scholar]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  useEffect(() => {
    fetchPublications();
  }, []);

  const fetchPublications = async () => {
    const { data, error } = await supabase
      .from('publications')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false });

    if (!error && data) {
      setPublications(data);
    }
    setLoading(false);
  };

  const years = useMemo(() => {
    const uniqueYears = new Set(publications.map(p => p.year));
    return Array.from(uniqueYears).sort((a, b) => b - a);
  }, [publications]);

  const filteredPublications = useMemo(() => {
    return publications.filter(pub => {
      const matchesSearch = !searchQuery || 
        pub.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pub.authors.some(a => a.toLowerCase().includes(searchQuery.toLowerCase())) ||
        pub.keywords?.some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesType = selectedType === 'all' || pub.publication_type === selectedType;
      const matchesYear = selectedYear === 'all' || pub.year.toString() === selectedYear;

      return matchesSearch && matchesType && matchesYear;
    });
  }, [publications, searchQuery, selectedType, selectedYear]);

  const totalCitations = scholar?.metrics?.citations ?? publications.reduce((sum, p) => sum + (p.citation_count || 0), 0);

  const groupedPublications = useMemo(() => {
    const groups: Record<number, MergedPublication[]> = {};
    filteredPublications.forEach(pub => {
      if (!groups[pub.year]) groups[pub.year] = [];
      groups[pub.year].push(pub);
    });
    return groups;
  }, [filteredPublications]);

  const sortedYears = Object.keys(groupedPublications).map(Number).sort((a, b) => b - a);

  return (
    <Layout>
      <SEOHead 
        title="Publications"
        description="Peer-reviewed research papers and conference proceedings by Raihan Raaz on power systems, AI/ML, smart grids, and renewable energy."
        url="/publications"
        keywords={['Publications', 'Research', 'Power Systems', 'AI ML', 'Smart Grid', 'Raihan Raaz']}
      />
      
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">Publications</h1>
            <p className="text-xl text-muted-foreground mb-10">
              Peer-reviewed research papers and conference proceedings
            </p>
            
            {/* Stats */}
            <div className="flex flex-wrap justify-center gap-8 sm:gap-12">
              <div className="text-center">
                <div className="text-4xl font-bold font-serif text-primary">{publications.length}</div>
                <div className="text-muted-foreground text-sm mt-1">Publications</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold font-serif text-primary">{totalCitations}</div>
                <div className="text-muted-foreground text-sm mt-1">Citations</div>
              </div>
              {scholar?.metrics && (
                <>
                  <div className="text-center">
                    <div className="text-4xl font-bold font-serif text-primary">{scholar.metrics.hIndex}</div>
                    <div className="text-muted-foreground text-sm mt-1">h-index</div>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl font-bold font-serif text-primary">{scholar.metrics.i10Index}</div>
                    <div className="text-muted-foreground text-sm mt-1">i10-index</div>
                  </div>
                </>
              )}
            </div>
            {scholar && (
              <p className="text-xs text-muted-foreground mt-6">
                Synced daily from{' '}
                <a href={scholar.profileUrl} target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">
                  Google Scholar
                </a>{' '}
                · last updated {new Date(scholar.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="pb-12">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-muted/50 border border-border">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search publications, authors, keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="w-full sm:w-44 bg-background">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="journal">Journal Articles</SelectItem>
                  <SelectItem value="conference">Conference Papers</SelectItem>
                  <SelectItem value="book_chapter">Book Chapters</SelectItem>
                  <SelectItem value="thesis">Thesis</SelectItem>
                  <SelectItem value="preprint">Preprints</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-full sm:w-32 bg-background">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {years.map(year => (
                    <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {(searchQuery || selectedType !== 'all' || selectedYear !== 'all') && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedType('all');
                    setSelectedYear('all');
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Publications List */}
      <section className="pb-20">
        <div className="container">
          {loading || scholarLoading ? (
            <div className="max-w-4xl mx-auto space-y-4">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-48 rounded-2xl" />
              ))}
            </div>
          ) : filteredPublications.length === 0 ? (
            <div className="text-center py-20">
              <BookOpen className="h-16 w-16 text-muted-foreground/50 mx-auto mb-6" />
              <h3 className="text-xl font-semibold mb-2">No publications found</h3>
              <p className="text-muted-foreground">Try adjusting your search criteria</p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-12">
              {sortedYears.map(year => (
                <div key={year}>
                  <div className="flex items-center gap-4 mb-6">
                    <h2 className="text-3xl font-bold font-serif">{year}</h2>
                    <Badge variant="secondary">{groupedPublications[year].length}</Badge>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                  <div className="space-y-4">
                    {groupedPublications[year].map(pub => (
                      <PublicationCard key={pub.id} pub={pub} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
