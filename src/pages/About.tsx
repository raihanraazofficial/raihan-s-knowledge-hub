import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Zap, Brain, Cpu, BookOpen, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import ReactMarkdown from 'react-markdown';

export default function About() {
  const queryClient = useQueryClient();

  // Fetch page content from database
  const { data: page, isLoading } = useQuery({
    queryKey: ['page-about'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .eq('slug', 'about')
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Set up realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('about-page-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pages',
          filter: 'slug=eq.about'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['page-about'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const researchInterests = [
    'Artificial Intelligence in Power Systems',
    'Machine Learning for Energy Forecasting',
    'Smart Grid Technologies',
    'Renewable Energy Integration',
    'Deep Learning Applications',
    'Power System Optimization',
  ];

  const skills = [
    'Python', 'MATLAB', 'TensorFlow', 'PyTorch', 
    'Power System Analysis', 'Data Analysis', 
    'Research Writing', 'Circuit Design',
    'Scikit-learn', 'Keras', 'LaTeX', 'Git'
  ];

  const researchAreas = [
    {
      icon: Zap,
      title: 'Power Systems',
      description: 'Analysis, optimization, and control of modern electrical power systems with focus on smart grid technologies and renewable energy integration.'
    },
    {
      icon: Brain,
      title: 'Artificial Intelligence',
      description: 'Application of AI techniques including deep learning, neural networks, and optimization algorithms to engineering problems.'
    },
    {
      icon: Cpu,
      title: 'Machine Learning',
      description: 'Development of predictive models for energy forecasting, fault detection, and system optimization using ML techniques.'
    },
    {
      icon: BookOpen,
      title: 'Education',
      description: 'Creating accessible educational content and resources to help students and professionals learn EEE and AI concepts.'
    },
  ];

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">
              {page?.title || 'About Me'}
            </h1>
            <p className="text-xl text-muted-foreground">
              Researcher • Educator • EEE Professional
            </p>
          </div>
        </div>
      </section>

      {/* Dynamic Content Section */}
      {page?.content && (
        <section className="py-20 bg-muted/30">
          <div className="container">
            <div className="max-w-4xl mx-auto prose prose-lg dark:prose-invert">
              <ReactMarkdown>{page.content}</ReactMarkdown>
            </div>
          </div>
        </section>
      )}

      {/* Biography Section - Show if no dynamic content */}
      {!page?.content && (
        <section className="py-20 bg-muted/30">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <div className="grid md:grid-cols-[1fr_2fr] gap-12 items-start">
                {/* Photo Placeholder */}
                <div className="aspect-[3/4] rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-border flex items-center justify-center">
                  <span className="text-6xl font-serif text-primary/30">RR</span>
                </div>
                
                {/* Bio Content */}
                <div>
                  <div className="w-10 h-1 bg-amber-500 mb-6" />
                  <h2 className="text-3xl font-bold font-serif mb-6">Biography</h2>
                  {isLoading ? (
                    <div className="space-y-4">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  ) : (
                    <div className="space-y-4 text-muted-foreground text-lg leading-relaxed">
                      <p>
                        I am <strong className="text-foreground">Raihan Raaz</strong>, an Electrical and Electronic 
                        Engineering (EEE) researcher based in Bangladesh. My journey in engineering began with a 
                        deep curiosity about how electricity powers our modern world and has evolved into a 
                        passion for applying cutting-edge AI and machine learning techniques to solve complex 
                        problems in power systems.
                      </p>
                      <p>
                        My research focuses on the intersection of artificial intelligence and power system 
                        engineering. I am particularly interested in developing intelligent systems that can 
                        predict, optimize, and manage electrical grids more efficiently.
                      </p>
                      <p>
                        Beyond research, I am committed to education and knowledge sharing. I believe that 
                        accessible education is key to advancing technology in developing nations.
                      </p>
                    </div>
                  )}
                  <div className="mt-8">
                    <Button asChild>
                      <Link to="/cv">
                        View Full CV
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Research Areas */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl font-bold font-serif mb-4">Research Interests</h2>
              <p className="text-muted-foreground text-lg">Areas of focus and expertise</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              {researchAreas.map((area, index) => (
                <div 
                  key={index}
                  className="group p-8 rounded-2xl border border-border bg-card hover:border-primary/30 hover:shadow-lg transition-all duration-300"
                >
                  <area.icon className="h-10 w-10 text-primary mb-4 group-hover:scale-110 transition-transform" />
                  <h3 className="text-xl font-semibold mb-3">{area.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{area.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Skills */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h2 className="text-4xl font-bold font-serif mb-4">Skills & Expertise</h2>
            <p className="text-muted-foreground text-lg mb-10">Tools and technologies I work with</p>
            
            <div className="flex flex-wrap gap-3 justify-center">
              {skills.map((skill) => (
                <Badge 
                  key={skill} 
                  variant="secondary" 
                  className="px-5 py-2.5 text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors cursor-default"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Focus Areas List */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl font-bold font-serif">Focus Areas</h2>
            </div>
            
            <div className="grid md:grid-cols-2 gap-x-12 gap-y-4">
              {researchInterests.map((interest) => (
                <div 
                  key={interest} 
                  className="flex items-center gap-4 py-3 border-b border-border last:border-0"
                >
                  <div className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                  <span className="text-foreground">{interest}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}