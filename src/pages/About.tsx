import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Zap, Brain, Cpu, BookOpen, ArrowRight, Award, GraduationCap, Briefcase, Mail, Phone, MapPin, Linkedin, Github, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import ReactMarkdown from 'react-markdown';
import graduationPhoto from '@/assets/graduation-photo.jpg';
import SEOHead from '@/components/SEOHead';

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
    'Power System Analysis & Optimization',
    'Deep Learning & Neural Networks',
    'Smart Grid Technologies',
    'Renewable Energy Integration',
    'Machine Learning for Energy Forecasting',
    'ATM Security Systems',
  ];

  const skills = [
    'Python', 'MATLAB', 'DIgSILENT PowerFactory', 'PSCAD', 
    'TensorFlow', 'PyTorch', 'PLC Programming', 'SCADA',
    'Power System Analysis', 'CCNA Networking', 
    'Research Writing', 'Data Analysis',
    'Scikit-learn', 'Keras', 'LaTeX', 'Git'
  ];

  const researchAreas = [
    {
      icon: Zap,
      title: 'Power Systems',
      description: 'Advanced power system analysis using DIgSILENT PowerFactory, PSCAD, and ETAP. Focus on smart grid technologies, load flow analysis, and system optimization.'
    },
    {
      icon: Brain,
      title: 'Deep Learning & AI',
      description: 'Application of deep learning techniques including CNNs, RNNs, and neural networks for security systems, energy forecasting, and fault detection.'
    },
    {
      icon: Cpu,
      title: 'Machine Learning',
      description: 'Development of predictive models for energy systems, ATM security using ML/DL, and optimization algorithms for engineering applications.'
    },
    {
      icon: BookOpen,
      title: 'Education & Training',
      description: 'Instructor for DIgSILENT PowerFactory skill development programs. Creating accessible educational content for EEE and AI concepts.'
    },
  ];

  const experience = [
    {
      title: 'Research Assistant',
      organization: 'BRAC University',
      period: 'July 2025 - Present',
      description: 'Conducting research on power systems and renewable energy. Working with advanced simulation tools and data analysis.',
      current: true,
    },
    {
      title: 'Instructor',
      organization: '8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory',
      period: '2025 - Present',
      description: 'Teaching Advanced Power System Analysis using DIgSILENT PowerFactory. Empowering students with industry-standard simulation tools.',
      current: true,
    },
    {
      title: 'Research Associate',
      organization: 'Institute of Water Modelling (IWM)',
      period: 'April 2025 - July 2025',
      description: 'TARERAP Project under SREDA financed by World Bank - Technical Assistance for Renewable Energy Resource Assessment and Power Sector Planning in Bangladesh.',
      current: false,
    },
    {
      title: 'Research Assistant',
      organization: 'American International University-Bangladesh (AIUB)',
      period: 'July 2024 - January 2025',
      description: 'Research under Dr. Shameem Ahmad (now Associate Professor at BRAC University). Focus on AI/ML applications in power systems.',
      current: false,
    },
    {
      title: 'Engineer Intern',
      organization: 'Dhaka Electric Supply Company (DESCO)',
      period: 'May 2023 - June 2023',
      description: 'Practical experience in power distribution systems, grid operations, and electrical engineering applications.',
      current: false,
    },
  ];

  const awards = [
    {
      title: "Dean's List Honors",
      organization: "AIUB",
      description: "For Academic Excellence in EEE program",
    },
    {
      title: "Dean's Award",
      organization: "AIUB",
      description: "Best Capstone Project: Deep Learning Based ATM-Booth Security System",
    },
    {
      title: "Summa-Cum Laude (Gold Medalist)",
      organization: "AIUB",
      description: "Highest Distinction for High CGPA",
    },
  ];

  // If there's dynamic content from admin, show that instead of hardcoded sections
  if (page?.content) {
    return (
      <Layout>
        <SEOHead
          title={page.meta_title || page.title || 'About'}
          description={page.meta_description || 'About Raihan Raaz'}
        />
        <section className="py-20 md:py-28 bg-background">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">
                {page.title || 'About Me'}
              </h1>
              <p className="text-xl text-muted-foreground">
                Researcher • Engineer • Programmer
              </p>
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30">
          <div className="container">
            <div 
              className="max-w-4xl mx-auto prose prose-lg dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: page.content }}
            />
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">
              About Me
            </h1>
            <p className="text-xl text-muted-foreground">
              Researcher • Engineer • Programmer
            </p>
          </div>
        </div>
      </section>

      {/* Biography Section - Default hardcoded content */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-[1fr_2fr] gap-12 items-start">
              {/* Photo */}
              <div className="space-y-6">
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border-4 border-amber-500/30 shadow-xl">
                  <img 
                    src={graduationPhoto} 
                    alt="Raihan Uddin (Raaz)"
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* Quick Contact */}
                <div className="space-y-3 p-4 rounded-xl bg-card border border-border">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Quick Contact</h4>
                  <div className="space-y-2 text-sm">
                    <a href="mailto:uddin.raihan@bracu.ac.bd" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                      <Mail className="h-4 w-4" />
                      uddin.raihan@bracu.ac.bd
                    </a>
                    <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-muted-foreground hover:text-green-500 transition-colors">
                      <Phone className="h-4 w-4" />
                      +880 1970-736970
                    </a>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      Dhaka, Bangladesh
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <a href="https://www.linkedin.com/in/raihanraazofficial/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors">
                      <Linkedin className="h-4 w-4" />
                    </a>
                    <a href="https://github.com/raihanraazofficial" target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors">
                      <Github className="h-4 w-4" />
                    </a>
                    <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors">
                      <GraduationCap className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
              
              {/* Bio Content */}
              <div>
                <div className="w-10 h-1 bg-amber-500 mb-6" />
                <h2 className="text-3xl font-bold font-serif mb-6">Raihan Raaz</h2>
                
                {isLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                ) : (
                  <div className="space-y-4 text-muted-foreground text-lg leading-relaxed text-justify">
                    <p>
                      I am <strong className="text-foreground">Raihan Raaz</strong>, a researcher in Electrical and Electronic Engineering
                      with a strong focus on <strong className="text-amber-500">power systems</strong>, <strong className="text-amber-500">artificial intelligence</strong>, 
                      and <strong className="text-amber-500">machine learning</strong>. I am currently working as a Research Assistant at 
                      <strong className="text-foreground"> BRAC University</strong> where my research concentrates on power system analysis, 
                      renewable energy integration, and data-driven optimization techniques.
                    </p>
                    <p>
                      My academic background includes a <strong className="text-foreground">Master of Science</strong> and 
                      <strong className="text-foreground"> Bachelor of Science</strong> in Electrical and Electronic Engineering from 
                      <strong className="text-foreground"> American International University-Bangladesh (AIUB)</strong>, where I achieved 
                      <strong className="text-amber-500"> Summa Cum Laude (Gold Medal) with Highest Distinction</strong>. My research interests
                      lie at the intersection of modern power systems, advanced simulation tools, and intelligent algorithms, with particular 
                      emphasis on AI and ML-based applications in power system operation, planning, and security.
                    </p>
                    <p>
                      I have hands-on experience with industry-standard tools such as <strong className="text-foreground">DIgSILENT PowerFactory</strong>, 
                      <strong className="text-foreground"> PSCAD</strong>, <strong className="text-foreground">ETAP</strong>, 
                      <strong className="text-foreground"> MATLAB</strong>, and Python-based machine learning frameworks. Alongside research, 
                      I am actively involved in teaching and training, where I instruct advanced power system analysis using professional 
                      simulation environments. I am passionate about translating theoretical research into practical solutions that contribute 
                      to sustainable and resilient energy systems.
                    </p>
                  </div>
                )}
                
                <div className="mt-8 flex flex-wrap gap-4">
                  <Button asChild>
                    <Link to="/cv">
                      View Full CV
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="bg-green-500/10 border-green-500/30 hover:bg-green-500/20 text-green-600 dark:text-green-400">
                    <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer">
                      <Phone className="mr-2 h-4 w-4" />
                      WhatsApp
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Experience Section */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl font-bold font-serif mb-4">Professional Experience</h2>
              <p className="text-muted-foreground text-lg">My journey in research and engineering</p>
            </div>
            
            <div className="space-y-6">
              {experience.map((exp, index) => (
                <div 
                  key={index}
                  className="relative pl-8 pb-6 border-l-2 border-border last:border-0"
                >
                  <div className={`absolute -left-2.5 top-0 h-5 w-5 rounded-full border-4 ${exp.current ? 'bg-amber-500 border-amber-500/20' : 'bg-muted border-border'}`} />
                  
                  <div className="p-6 rounded-2xl bg-card border border-border hover:border-amber-500/30 transition-colors">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h3 className="font-semibold text-lg">{exp.title}</h3>
                        <p className="text-primary font-medium">{exp.organization}</p>
                      </div>
                      {exp.current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{exp.period}</p>
                    <p className="text-muted-foreground">{exp.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Awards Section */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl font-bold font-serif mb-4">Awards & Achievements</h2>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              {awards.map((award, index) => (
                <div 
                  key={index}
                  className="p-6 rounded-2xl bg-card border border-border hover:border-amber-500/50 transition-colors group"
                >
                  <Award className="h-10 w-10 text-amber-500 mb-4 group-hover:scale-110 transition-transform" />
                  <h4 className="font-semibold text-xl mb-1">{award.title}</h4>
                  <p className="text-primary font-medium mb-2">{award.organization}</p>
                  <p className="text-muted-foreground">{award.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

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
                  className="flex items-center gap-4 py-3 border-b border-border"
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
