import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Search, Filter, ArrowRight, Calendar, ExternalLink, Github, FolderOpen } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  featured_image: string | null;
  tags: string[];
  category: string;
  status: string;
  is_featured: boolean;
  start_date: string | null;
  end_date: string | null;
  external_link: string | null;
  github_link: string | null;
}

// Project Card with Image Overlay
const ProjectCard = ({ project, featured = false }: { project: Project; featured?: boolean }) => {
  const formatDate = (date: string | null) => {
    if (!date) return 'Present';
    return new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const defaultImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop';

  return (
    <Link 
      to={`/projects/${project.slug}`}
      className="group relative block overflow-hidden rounded-2xl bg-slate-800 h-full"
    >
      {/* Background Image */}
      <div className="absolute inset-0">
        <img 
          src={project.featured_image || defaultImage}
          alt={project.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/70 to-transparent" />
      </div>
      
      {/* Content */}
      <div className={`relative flex flex-col justify-end p-6 ${featured ? 'min-h-[380px]' : 'min-h-[320px]'}`}>
        {/* Status Badge */}
        <Badge 
          className={`absolute top-4 left-4 border-0 ${
            project.status === 'ongoing' 
              ? 'bg-green-500 hover:bg-green-600 text-white' 
              : 'bg-amber-500 hover:bg-amber-600 text-white'
          }`}
        >
          {project.status === 'ongoing' ? 'Ongoing' : 'Completed'}
        </Badge>

        {/* Featured Badge */}
        {project.is_featured && (
          <Badge className="absolute top-4 right-4 bg-primary/90 text-primary-foreground border-0">
            Featured
          </Badge>
        )}
        
        {/* Category */}
        {project.category && (
          <Badge variant="secondary" className="w-fit mb-3 bg-white/10 text-white border-0 text-xs">
            {project.category}
          </Badge>
        )}
        
        {/* Title */}
        <h3 className={`font-bold text-white mb-2 leading-tight group-hover:text-amber-300 transition-colors ${featured ? 'text-2xl md:text-3xl' : 'text-xl'}`}>
          {project.title}
        </h3>
        
        {/* Description */}
        <p className="text-slate-300 line-clamp-2 mb-4 text-sm leading-relaxed">
          {project.description}
        </p>
        
        {/* Meta Info */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-slate-400 text-sm">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formatDate(project.start_date)} - {formatDate(project.end_date)}
            </span>
          </div>
          
          {/* Links */}
          <div className="flex items-center gap-2">
            {project.github_link && (
              <a 
                href={project.github_link} 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <Github className="h-4 w-4" />
              </a>
            )}
            {project.external_link && (
              <a 
                href={project.external_link} 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        {/* Hover Arrow */}
        <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
          <ArrowRight className="h-6 w-6 text-amber-400" />
        </div>
      </div>
    </Link>
  );
};

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && data) {
      setProjects(data);
    }
    setLoading(false);
  };

  const categories = useMemo(() => {
    const cats = new Set(projects.map(p => p.category).filter(Boolean));
    return Array.from(cats);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter(project => {
      const matchesSearch = !searchQuery || 
        project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === 'all' || project.category === selectedCategory;
      const matchesStatus = selectedStatus === 'all' || project.status === selectedStatus;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [projects, searchQuery, selectedCategory, selectedStatus]);

  const featuredProjects = filteredProjects.filter(p => p.is_featured);
  const regularProjects = filteredProjects.filter(p => !p.is_featured);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedStatus('all');
  };

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">Projects</h1>
            <p className="text-xl text-muted-foreground">
              Research and development projects in EEE, AI, and Power Systems
            </p>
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
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full sm:w-44 bg-background">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-full sm:w-36 bg-background">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="ongoing">Ongoing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              {(searchQuery || selectedCategory !== 'all' || selectedStatus !== 'all') && (
                <Button variant="ghost" onClick={clearFilters} className="shrink-0">
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="pb-20">
        <div className="container">
          {loading ? (
            <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-[320px] rounded-2xl" />
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-20">
              <FolderOpen className="h-16 w-16 text-muted-foreground/50 mx-auto mb-6" />
              <h3 className="text-xl font-semibold mb-2">No projects found</h3>
              <p className="text-muted-foreground mb-6">Try adjusting your filters</p>
              <Button variant="outline" onClick={clearFilters}>Clear Filters</Button>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-12">
              {/* Featured Projects */}
              {featuredProjects.length > 0 && (
                <div>
                  <div className="grid md:grid-cols-2 gap-6">
                    {featuredProjects.map(project => (
                      <ProjectCard key={project.id} project={project} featured />
                    ))}
                  </div>
                </div>
              )}

              {/* Regular Projects */}
              {regularProjects.length > 0 && (
                <div>
                  {featuredProjects.length > 0 && (
                    <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                      <span className="w-8 h-0.5 bg-primary" />
                      All Projects
                    </h2>
                  )}
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {regularProjects.map(project => (
                      <ProjectCard key={project.id} project={project} />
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
