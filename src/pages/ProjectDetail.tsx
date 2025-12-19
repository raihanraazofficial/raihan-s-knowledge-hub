import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Calendar, ExternalLink, Github, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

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

export default function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProjects, setRelatedProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (slug) {
      fetchProject();
    }
  }, [slug]);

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

  if (loading) {
    return (
      <Layout>
        <section className="hero-gradient text-primary-foreground py-16 md:py-24">
          <div className="container">
            <Skeleton className="h-10 w-3/4 max-w-xl mx-auto bg-primary-foreground/20" />
          </div>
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
      {/* Hero */}
      <section className="hero-gradient text-primary-foreground py-16 md:py-24">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <Button asChild variant="ghost" size="sm" className="text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10 mb-6">
              <Link to="/projects">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Projects
              </Link>
            </Button>
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge variant="secondary">{project.category}</Badge>
              <Badge 
                variant={project.status === 'ongoing' ? 'default' : 'secondary'}
                className={project.status === 'ongoing' ? 'bg-green-600' : ''}
              >
                {project.status}
              </Badge>
              {project.is_featured && <Badge>Featured</Badge>}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">{project.title}</h1>
            <p className="text-xl opacity-90">{project.description}</p>
          </div>
        </div>
      </section>

      {/* Project Info */}
      <section className="py-8 border-b border-border bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap gap-6 text-sm">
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
              <div className="flex gap-2 ml-auto">
                {project.github_link && (
                  <Button asChild variant="outline" size="sm">
                    <a href={project.github_link} target="_blank" rel="noopener noreferrer">
                      <Github className="mr-2 h-4 w-4" />
                      GitHub
                    </a>
                  </Button>
                )}
                {project.external_link && (
                  <Button asChild variant="outline" size="sm">
                    <a href={project.external_link} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-2 h-4 w-4" />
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
      <section className="py-12">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-4 gap-8">
              {/* Main Content */}
              <div className="md:col-span-3">
                <div className="prose prose-lg max-w-none">
                  {project.content?.split('\n\n').map((paragraph, index) => (
                    <p key={index} className="text-muted-foreground mb-4 whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>

              {/* Sidebar */}
              <div className="md:col-span-1">
                <Card className="shadow-card sticky top-24">
                  <CardContent className="pt-6">
                    <h3 className="font-semibold mb-4">Technologies</h3>
                    <div className="flex flex-wrap gap-2">
                      {project.tags?.map(tag => (
                        <Badge key={tag} variant="secondary">{tag}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <section className="py-12 bg-muted/30">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-2xl font-bold mb-6">Related Projects</h2>
              <div className="grid md:grid-cols-3 gap-6">
                {relatedProjects.map(related => (
                  <Card key={related.id} className="shadow-card hover:shadow-lg transition-shadow">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold mb-2 line-clamp-2">{related.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{related.description}</p>
                      <Button asChild variant="outline" size="sm" className="w-full">
                        <Link to={`/projects/${related.slug}`}>View Project</Link>
                      </Button>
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