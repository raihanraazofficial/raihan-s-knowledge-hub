import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Search, Calendar, Clock, BookOpen, ArrowRight, SortAsc, SortDesc } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import SEOHead from '@/components/SEOHead';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  featured_image: string | null;
  published_at: string;
  reading_time: number;
  view_count: number;
  is_featured: boolean;
  category: { id: string; name: string; slug: string } | null;
  series: { id: string; name: string; slug: string } | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

// Blog Card with Image Overlay
const BlogCard = ({ post, featured = false }: { post: BlogPost; featured?: boolean }) => {
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric', year: 'numeric' 
    });
  };

  const defaultImage = `https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop`;

  return (
    <Link 
      to={`/blog/${post.slug}`}
      className="group relative block overflow-hidden rounded-xl sm:rounded-2xl h-full shadow-lg hover:shadow-2xl transition-all duration-500"
    >
      {/* Background Image */}
      <div className="absolute inset-0">
        <img 
          src={post.featured_image || defaultImage}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-slate-900/20 group-hover:via-slate-900/70 transition-colors duration-500" />
      </div>
      
      {/* Content */}
      <div className={`relative flex flex-col justify-end p-4 sm:p-5 md:p-6 ${featured ? 'min-h-[280px] sm:min-h-[340px] md:min-h-[400px]' : 'min-h-[240px] sm:min-h-[280px] md:min-h-[340px]'}`}>
        {/* Badges Row */}
        <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {post.is_featured && (
            <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0 font-semibold shadow-lg text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1">
              ⭐ Featured
            </Badge>
          )}
          {post.category && (
            <Badge className="bg-primary/90 backdrop-blur-sm hover:bg-primary text-primary-foreground border-0 shadow-md text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1">
              {post.category.name}
            </Badge>
          )}
          {post.series && (
            <Badge variant="outline" className="border-white/30 text-white/90 backdrop-blur-sm text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 hidden sm:inline-flex">
              Series
            </Badge>
          )}
        </div>
        
        {/* Title */}
        <h3 className={`font-bold text-white mb-2 sm:mb-3 leading-tight group-hover:text-amber-300 transition-colors duration-300 line-clamp-2 ${featured ? 'text-lg sm:text-xl md:text-2xl lg:text-3xl' : 'text-base sm:text-lg md:text-xl'}`}>
          {post.title}
        </h3>
        
        {/* Excerpt */}
        <p className="text-slate-300/90 line-clamp-2 mb-3 sm:mb-4 text-xs sm:text-sm leading-relaxed">
          {post.excerpt}
        </p>
        
        {/* Meta Info */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 sm:gap-4 text-slate-400 text-[10px] sm:text-xs md:text-sm">
            <span className="flex items-center gap-1 sm:gap-1.5">
              <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden xs:inline">{formatDate(post.published_at)}</span>
              <span className="xs:hidden">{new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
            </span>
            <span className="flex items-center gap-1 sm:gap-1.5">
              <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
              {post.reading_time} min
            </span>
          </div>

          {/* Read More Link */}
          <span className="flex items-center gap-1 text-amber-400 text-xs sm:text-sm font-medium opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-2 group-hover:translate-x-0 hidden sm:flex">
            Read More
            <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default function Blog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'popular'>('newest');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [postsRes, categoriesRes] = await Promise.all([
      supabase
        .from('blog_posts')
        .select(`
          id, title, slug, excerpt, featured_image, published_at, 
          reading_time, view_count, is_featured,
          category:blog_categories(id, name, slug),
          series:blog_series(id, name, slug)
        `)
        .eq('status', 'published')
        .order('is_featured', { ascending: false })
        .order('published_at', { ascending: false }),
      supabase.from('blog_categories').select('*').order('name')
    ]);

    if (postsRes.data) setPosts(postsRes.data);
    if (categoriesRes.data) setCategories(categoriesRes.data);
    setLoading(false);
  };

  // Extract available years from posts
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    posts.forEach(post => {
      if (post.published_at) {
        years.add(new Date(post.published_at).getFullYear().toString());
      }
    });
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a));
  }, [posts]);

  const filteredPosts = useMemo(() => {
    let filtered = posts.filter(post => {
      const matchesSearch = !searchQuery || 
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.excerpt?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === 'all' || post.category?.slug === selectedCategory;

      const matchesYear = selectedYear === 'all' || 
        (post.published_at && new Date(post.published_at).getFullYear().toString() === selectedYear);

      return matchesSearch && matchesCategory && matchesYear;
    });

    // Apply sorting
    if (sortOrder === 'newest') {
      filtered.sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
    } else if (sortOrder === 'oldest') {
      filtered.sort((a, b) => new Date(a.published_at).getTime() - new Date(b.published_at).getTime());
    } else if (sortOrder === 'popular') {
      filtered.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
    }

    return filtered;
  }, [posts, searchQuery, selectedCategory, selectedYear, sortOrder]);

  const featuredPosts = filteredPosts.filter(p => p.is_featured);
  const regularPosts = filteredPosts.filter(p => !p.is_featured);

  return (
    <Layout>
      <SEOHead 
        title="Blog"
        description="Insights, tutorials, and thoughts on engineering, AI, machine learning, power systems, and education by Raihan Raaz."
        url="/blog"
        keywords={['Blog', 'Tutorials', 'AI', 'Machine Learning', 'Power Systems', 'Engineering', 'Raihan Raaz']}
      />
      
      {/* Hero Section */}
      <section className="py-12 sm:py-16 md:py-20 lg:py-28 bg-background">
        <div className="container px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            {/* Accent Line */}
            <div className="w-10 sm:w-12 h-1 bg-amber-500 mx-auto mb-4 sm:mb-6" />
            
            {/* Title with Serif Font */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6 font-serif text-foreground">
              Blog
            </h1>
            
            {/* Subtitle */}
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-xl mx-auto px-4">
              Insights, tutorials, and thoughts on engineering, AI, and education.
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="pb-8 sm:pb-12">
        <div className="container px-4 sm:px-6">
          <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 ${
                  selectedCategory === 'all'
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                    : 'bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground'
                }`}
              >
                All Posts
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 ${
                    selectedCategory === cat.slug
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                      : 'bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Search and Filters Row */}
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 items-stretch sm:items-center justify-center">
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search articles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 sm:pl-10 h-9 sm:h-10 rounded-full bg-muted/50 border-border text-sm"
                />
              </div>

              <div className="flex gap-2 sm:gap-4">
                {/* Year Filter */}
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="flex-1 sm:w-32 h-9 sm:h-10 rounded-full text-xs sm:text-sm">
                    <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {availableYears.map(year => (
                      <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Sort Order */}
                <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as any)}>
                  <SelectTrigger className="flex-1 sm:w-36 h-9 sm:h-10 rounded-full text-xs sm:text-sm">
                    {sortOrder === 'newest' ? (
                      <SortDesc className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2 text-muted-foreground" />
                    ) : (
                      <SortAsc className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2 text-muted-foreground" />
                    )}
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="popular">Most Popular</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Posts Grid */}
      <section className="pb-12 sm:pb-16 md:pb-20">
        <div className="container px-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-5xl mx-auto">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-[240px] sm:h-[280px] md:h-[320px] rounded-xl sm:rounded-2xl" />
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="text-center py-12 sm:py-16 md:py-20">
              <BookOpen className="h-12 w-12 sm:h-16 sm:w-16 text-muted-foreground/50 mx-auto mb-4 sm:mb-6" />
              <h3 className="text-lg sm:text-xl font-semibold mb-2">No articles found</h3>
              <p className="text-sm sm:text-base text-muted-foreground">Try adjusting your search or filter</p>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-8 sm:space-y-12">
              {/* Featured Posts - Large Cards */}
              {featuredPosts.length > 0 && (
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    {featuredPosts.map(post => (
                      <BlogCard key={post.id} post={post} featured />
                    ))}
                  </div>
                </div>
              )}

              {/* Regular Posts */}
              {regularPosts.length > 0 && (
                <div>
                  {featuredPosts.length > 0 && (
                    <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
                      <span className="w-6 sm:w-8 h-0.5 bg-primary" />
                      Latest Articles
                    </h2>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {regularPosts.map(post => (
                      <BlogCard key={post.id} post={post} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
