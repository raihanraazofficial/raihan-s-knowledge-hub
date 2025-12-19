import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Search, FileText, ExternalLink, BookOpen, Users, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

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

export default function Publications() {
  const [publications, setPublications] = useState<Publication[]>([]);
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

  // Group by year
  const groupedPublications = useMemo(() => {
    const groups: Record<number, Publication[]> = {};
    filteredPublications.forEach(pub => {
      if (!groups[pub.year]) groups[pub.year] = [];
      groups[pub.year].push(pub);
    });
    return groups;
  }, [filteredPublications]);

  const sortedYears = Object.keys(groupedPublications)
    .map(Number)
    .sort((a, b) => b - a);

  const formatAuthors = (authors: string[]) => {
    if (authors.length <= 3) return authors.join(', ');
    return `${authors.slice(0, 3).join(', ')}, et al.`;
  };

  const getVenueInfo = (pub: Publication) => {
    if (pub.journal_name) {
      let venue = pub.journal_name;
      if (pub.volume) venue += `, ${pub.volume}`;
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
    <Layout>
      {/* Hero */}
      <section className="hero-gradient text-primary-foreground py-16 md:py-24">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Publications</h1>
            <p className="text-xl opacity-90">
              Peer-reviewed research papers and conference proceedings
            </p>
            <div className="mt-6 flex justify-center gap-8 text-sm">
              <div className="text-center">
                <div className="text-3xl font-bold">{publications.length}</div>
                <div className="opacity-80">Publications</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">
                  {publications.reduce((sum, p) => sum + (p.citation_count || 0), 0)}
                </div>
                <div className="opacity-80">Citations</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-8 border-b border-border bg-muted/30">
        <div className="container">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search publications, authors, keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-full md:w-48">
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
              <SelectTrigger className="w-full md:w-32">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                {years.map(year => (
                  <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Publications List */}
      <section className="py-12">
        <div className="container">
          {loading ? (
            <div className="space-y-6 max-w-4xl mx-auto">
              {[1, 2, 3, 4].map(i => (
                <Card key={i} className="shadow-card">
                  <CardContent className="pt-6">
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2 mb-4" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredPublications.length === 0 ? (
            <div className="text-center py-16">
              <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No publications found</h3>
              <p className="text-muted-foreground">Try adjusting your search criteria</p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-12">
              {sortedYears.map(year => (
                <div key={year}>
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                    <Calendar className="h-6 w-6 text-primary" />
                    {year}
                    <Badge variant="secondary" className="ml-2">
                      {groupedPublications[year].length}
                    </Badge>
                  </h2>
                  <div className="space-y-4">
                    {groupedPublications[year].map(pub => (
                      <Card key={pub.id} className="shadow-card hover:shadow-lg transition-shadow">
                        <CardContent className="pt-6">
                          <div className="flex items-start gap-4">
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <Link 
                                  to={`/publications/${pub.slug}`}
                                  className="text-lg font-semibold hover:text-primary transition-colors"
                                >
                                  {pub.title}
                                </Link>
                                {pub.is_featured && (
                                  <Badge className="shrink-0">Featured</Badge>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                                <Users className="h-4 w-4" />
                                <span>{formatAuthors(pub.authors)}</span>
                              </div>

                              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                                <Badge variant="outline" className="text-xs">
                                  {typeLabels[pub.publication_type]}
                                </Badge>
                                <span className="italic">{getVenueInfo(pub)}</span>
                              </div>

                              <div className="flex flex-wrap gap-2 mb-4">
                                {pub.keywords?.slice(0, 4).map(keyword => (
                                  <Badge key={keyword} variant="secondary" className="text-xs">
                                    {keyword}
                                  </Badge>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <Button asChild variant="outline" size="sm">
                                  <Link to={`/publications/${pub.slug}`}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    Details
                                  </Link>
                                </Button>
                                {pub.doi && (
                                  <Button asChild variant="ghost" size="sm">
                                    <a 
                                      href={`https://doi.org/${pub.doi}`} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                    >
                                      <ExternalLink className="mr-2 h-4 w-4" />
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
                                {pub.citation_count > 0 && (
                                  <span className="text-xs text-muted-foreground">
                                    Cited by {pub.citation_count}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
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