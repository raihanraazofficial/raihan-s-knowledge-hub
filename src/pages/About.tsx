import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/ui/badge';
import { Zap, Brain, Cpu, BookOpen, ArrowRight, Award, Mail, Phone, MapPin, Linkedin, Github, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import graduationPhoto from '@/assets/graduation-photo.jpg';
import SEOHead from '@/components/SEOHead';

const iconMap: Record<string, any> = { zap: Zap, brain: Brain, cpu: Cpu, 'book-open': BookOpen };

export default function About() {
  const { data: experiences = [], isLoading: loadingExp } = useQuery({
    queryKey: ['profile-experiences-about'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_experiences').select('*').eq('show_on_about', true).order('order_index');
      return data || [];
    },
  });

  const { data: awards = [], isLoading: loadingAwards } = useQuery({
    queryKey: ['profile-awards'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_awards').select('*').order('order_index');
      return data || [];
    },
  });

  const { data: researchAreas = [] } = useQuery({
    queryKey: ['profile-research-areas'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_research_areas').select('*').order('order_index');
      return data || [];
    },
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['profile-skills-about'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_skills').select('*').eq('show_on_about', true).order('order_index');
      return data || [];
    },
  });

  const { data: researchInterests = [] } = useQuery({
    queryKey: ['profile-research-interests'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_research_interests').select('*').order('order_index');
      return data || [];
    },
  });

  const { data: page } = useQuery({
    queryKey: ['page-about'],
    queryFn: async () => {
      const { data } = await supabase.from('pages').select('*').eq('slug', 'about').eq('status', 'published').maybeSingle();
      return data;
    },
  });

  const isLoading = loadingExp || loadingAwards;

  return (
    <Layout>
      <SEOHead
        title={page?.meta_title || 'About'}
        description={page?.meta_description || 'About Raihan Raaz - AI/ML Researcher'}
      />

      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">About Me</h1>
            <p className="text-xl text-muted-foreground">Researcher • Engineer • Programmer</p>
          </div>
        </div>
      </section>

      {/* Biography Section */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-[1fr_2fr] gap-12 items-start">
              <div className="space-y-6">
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border-4 border-amber-500/30 shadow-xl">
                  <img src={graduationPhoto} alt="Raihan Uddin (Raaz)" className="w-full h-full object-cover" />
                </div>
                <div className="space-y-3 p-4 rounded-xl bg-card border border-border">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Quick Contact</h4>
                  <div className="space-y-2 text-sm">
                    <a href="mailto:uddin.raihan@bracu.ac.bd" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                      <Mail className="h-4 w-4" />uddin.raihan@bracu.ac.bd
                    </a>
                    <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-muted-foreground hover:text-green-500 transition-colors">
                      <Phone className="h-4 w-4" />+880 1970-736970
                    </a>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />Dhaka, Bangladesh
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <a href="https://www.linkedin.com/in/raihanraazofficial/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors"><Linkedin className="h-4 w-4" /></a>
                    <a href="https://github.com/raihanraazofficial" target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors"><Github className="h-4 w-4" /></a>
                    <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors"><GraduationCap className="h-4 w-4" /></a>
                  </div>
                </div>
              </div>
              <div>
                <div className="w-10 h-1 bg-amber-500 mb-6" />
                <h2 className="text-3xl font-bold font-serif mb-6">Raihan Raaz</h2>
                <div className="space-y-4 text-muted-foreground text-lg leading-relaxed text-justify">
                  <p>
                    I am <strong className="text-foreground">Raihan Raaz</strong>, a researcher in Electrical and Electronic Engineering
                    with a strong focus on <strong className="text-amber-500">power systems</strong>, <strong className="text-amber-500">artificial intelligence</strong>, 
                    and <strong className="text-amber-500">machine learning</strong>. I am currently working as a Sessional Faculty Member at 
                    <strong className="text-foreground"> American International University-Bangladesh (AIUB)</strong>, where my teaching and research concentrate on power system analysis, 
                    renewable energy integration, and data-driven optimization techniques.
                  </p>
                  <p>
                    My academic background includes a <strong className="text-foreground">Master of Science</strong> and 
                    <strong className="text-foreground"> Bachelor of Science</strong> in Electrical and Electronic Engineering from 
                    <strong className="text-foreground"> American International University-Bangladesh (AIUB)</strong>, where I achieved 
                    <strong className="text-amber-500"> Summa Cum Laude (Gold Medal) with Highest Distinction</strong>.
                  </p>
                  <p>
                    I have hands-on experience with industry-standard tools such as <strong className="text-foreground">DIgSILENT PowerFactory</strong>, 
                    <strong className="text-foreground"> PSCAD</strong>, <strong className="text-foreground">ETAP</strong>, 
                    <strong className="text-foreground"> MATLAB</strong>, and Python-based machine learning frameworks.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-4">
                  <Button asChild><Link to="/cv">View Full CV<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                  <Button asChild variant="outline" className="bg-green-500/10 border-green-500/30 hover:bg-green-500/20 text-green-600 dark:text-green-400">
                    <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer"><Phone className="mr-2 h-4 w-4" />WhatsApp</a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Experience Section - FROM DATABASE */}
      {experiences.length > 0 && (
        <section className="py-20">
          <div className="container">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
                <h2 className="text-4xl font-bold font-serif mb-4">Professional Experience</h2>
                <p className="text-muted-foreground text-lg">My journey in research and engineering</p>
              </div>
              <div className="space-y-6">
                {experiences.map((exp: any) => (
                  <div key={exp.id} className="relative pl-8 pb-6 border-l-2 border-border last:border-0">
                    <div className={`absolute -left-2.5 top-0 h-5 w-5 rounded-full border-4 ${exp.is_current ? 'bg-amber-500 border-amber-500/20' : 'bg-muted border-border'}`} />
                    <div className="p-6 rounded-2xl bg-card border border-border hover:border-amber-500/30 transition-colors">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h3 className="font-semibold text-lg">{exp.title}</h3>
                          <p className="text-primary font-medium">{exp.organization}</p>
                        </div>
                        {exp.is_current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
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
      )}

      {/* Awards Section - FROM DATABASE */}
      {awards.length > 0 && (
        <section className="py-20 bg-muted/30">
          <div className="container">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
                <h2 className="text-4xl font-bold font-serif mb-4">Awards & Achievements</h2>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                {awards.map((award: any) => (
                  <div key={award.id} className="p-6 rounded-2xl bg-card border border-border hover:border-amber-500/50 transition-colors group">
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
      )}

      {/* Research Areas - FROM DATABASE */}
      {researchAreas.length > 0 && (
        <section className="py-20">
          <div className="container">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
                <h2 className="text-4xl font-bold font-serif mb-4">Research Interests</h2>
                <p className="text-muted-foreground text-lg">Areas of focus and expertise</p>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                {researchAreas.map((area: any) => {
                  const IconComponent = iconMap[area.icon] || Zap;
                  return (
                    <div key={area.id} className="group p-8 rounded-2xl border border-border bg-card hover:border-primary/30 hover:shadow-lg transition-all duration-300">
                      <IconComponent className="h-10 w-10 text-primary mb-4 group-hover:scale-110 transition-transform" />
                      <h3 className="text-xl font-semibold mb-3">{area.title}</h3>
                      <p className="text-muted-foreground leading-relaxed">{area.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Skills - FROM DATABASE */}
      {skills.length > 0 && (
        <section className="py-20 bg-muted/30">
          <div className="container">
            <div className="max-w-4xl mx-auto text-center">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl font-bold font-serif mb-4">Skills & Expertise</h2>
              <p className="text-muted-foreground text-lg mb-10">Tools and technologies I work with</p>
              <div className="flex flex-wrap gap-3 justify-center">
                {skills.map((skill: any) => (
                  <Badge key={skill.id} variant="secondary" className="px-5 py-2.5 text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors cursor-default">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Focus Areas - FROM DATABASE */}
      {researchInterests.length > 0 && (
        <section className="py-20">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
                <h2 className="text-4xl font-bold font-serif">Focus Areas</h2>
              </div>
              <div className="grid md:grid-cols-2 gap-x-12 gap-y-4">
                {researchInterests.map((interest: any) => (
                  <div key={interest.id} className="flex items-center gap-4 py-3 border-b border-border">
                    <div className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-foreground">{interest.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}
