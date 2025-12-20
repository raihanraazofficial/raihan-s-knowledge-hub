import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, GraduationCap, Briefcase, Award, Code, Wrench, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import ReactMarkdown from 'react-markdown';

export default function CV() {
  const queryClient = useQueryClient();

  // Fetch page content from database
  const { data: page, isLoading } = useQuery({
    queryKey: ['page-cv'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .eq('slug', 'cv')
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Set up realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('cv-page-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pages',
          filter: 'slug=eq.cv'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['page-cv'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const education = [
    {
      degree: "Bachelor of Science in Electrical and Electronic Engineering",
      institution: "University Name, Bangladesh",
      period: "Expected Graduation: 2025",
      description: "Focused on power systems, control systems, and applications of AI in electrical engineering.",
      current: true,
    },
    {
      degree: "Higher Secondary Certificate (HSC)",
      institution: "College Name, Bangladesh",
      period: "Year of Completion",
      description: "Science group with focus on Physics, Chemistry, and Mathematics.",
      current: false,
    },
  ];

  const experience = [
    {
      title: "Research Assistant",
      company: "Research Lab / Institution Name",
      period: "2023 - Present",
      responsibilities: [
        "Conducted research on AI applications in power system optimization",
        "Developed machine learning models for energy forecasting",
        "Published research papers in peer-reviewed journals",
      ],
      current: true,
    },
    {
      title: "Teaching Assistant",
      company: "University Name",
      period: "2022 - 2023",
      responsibilities: [
        "Assisted in conducting lab sessions for circuit analysis courses",
        "Mentored junior students in project work",
      ],
      current: false,
    },
  ];

  const skills = {
    "Programming Languages": ["Python", "MATLAB", "C/C++", "JavaScript"],
    "AI/ML Frameworks": ["TensorFlow", "PyTorch", "Scikit-learn", "Keras"],
    "Engineering Tools": ["ETAP", "Simulink", "PSpice", "AutoCAD"],
    "Other Skills": ["Research Writing", "Data Analysis", "LaTeX", "Git"],
  };

  const awards = [
    { title: "Academic Excellence Award", organization: "University Name", year: "2023" },
    { title: "Best Paper Award", organization: "Conference Name", year: "2023" },
    { title: "Research Grant Recipient", organization: "Funding Organization", year: "2022" },
  ];

  // If there's dynamic content, show that instead
  if (page?.content) {
    return (
      <Layout>
        {/* Hero Section */}
        <section className="py-20 md:py-28 bg-background">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">
                {page.title || 'Curriculum Vitae'}
              </h1>
              <p className="text-xl text-muted-foreground mb-8">
                Academic and Professional Background
              </p>
              <Button size="lg">
                <Download className="mr-2 h-5 w-5" />
                Download PDF
              </Button>
            </div>
          </div>
        </section>

        {/* Dynamic Content */}
        <section className="py-20">
          <div className="container">
            <div className="max-w-4xl mx-auto prose prose-lg dark:prose-invert">
              <ReactMarkdown>{page.content}</ReactMarkdown>
            </div>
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
            <h1 className="text-5xl md:text-6xl font-bold font-serif mb-6">Curriculum Vitae</h1>
            <p className="text-xl text-muted-foreground mb-8">
              Academic and Professional Background
            </p>
            <Button size="lg">
              <Download className="mr-2 h-5 w-5" />
              Download PDF
            </Button>
          </div>
        </div>
      </section>

      <div className="container pb-20">
        <div className="max-w-4xl mx-auto space-y-16">
          
          {isLoading ? (
            <div className="space-y-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <>
              {/* Education */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <GraduationCap className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Education</h2>
                </div>
                
                <div className="space-y-6">
                  {education.map((edu, index) => (
                    <div 
                      key={index}
                      className={`relative pl-8 pb-6 ${index !== education.length - 1 ? 'border-l-2' : ''} ${edu.current ? 'border-primary' : 'border-border'}`}
                    >
                      {/* Timeline Dot */}
                      <div className={`absolute -left-2.5 top-0 h-5 w-5 rounded-full border-4 ${edu.current ? 'bg-primary border-primary/20' : 'bg-muted border-border'}`} />
                      
                      <div className="p-6 rounded-2xl bg-muted/50 border border-border hover:border-primary/30 transition-colors">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-semibold text-lg">{edu.degree}</h3>
                          {edu.current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
                        </div>
                        <p className="text-primary font-medium mb-1">{edu.institution}</p>
                        <p className="text-sm text-muted-foreground mb-3">{edu.period}</p>
                        <p className="text-muted-foreground">{edu.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Experience */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Briefcase className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Experience</h2>
                </div>
                
                <div className="space-y-6">
                  {experience.map((exp, index) => (
                    <div 
                      key={index}
                      className={`relative pl-8 pb-6 ${index !== experience.length - 1 ? 'border-l-2' : ''} ${exp.current ? 'border-primary' : 'border-border'}`}
                    >
                      <div className={`absolute -left-2.5 top-0 h-5 w-5 rounded-full border-4 ${exp.current ? 'bg-primary border-primary/20' : 'bg-muted border-border'}`} />
                      
                      <div className="p-6 rounded-2xl bg-muted/50 border border-border hover:border-primary/30 transition-colors">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-semibold text-lg">{exp.title}</h3>
                          {exp.current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
                        </div>
                        <p className="text-primary font-medium mb-1">{exp.company}</p>
                        <p className="text-sm text-muted-foreground mb-4">{exp.period}</p>
                        <ul className="space-y-2">
                          {exp.responsibilities.map((item, i) => (
                            <li key={i} className="flex items-start gap-3 text-muted-foreground">
                              <div className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Skills */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Code className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Technical Skills</h2>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  {Object.entries(skills).map(([category, items]) => (
                    <div 
                      key={category}
                      className="p-6 rounded-2xl bg-muted/50 border border-border"
                    >
                      <h4 className="font-semibold mb-4 flex items-center gap-2">
                        <Wrench className="h-4 w-4 text-primary" />
                        {category}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {items.map((skill) => (
                          <Badge 
                            key={skill} 
                            variant="secondary"
                            className="hover:bg-primary hover:text-primary-foreground transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Awards */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Award className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Awards & Achievements</h2>
                </div>
                
                <div className="grid md:grid-cols-3 gap-4">
                  {awards.map((award, index) => (
                    <div 
                      key={index}
                      className="p-6 rounded-2xl bg-muted/50 border border-border hover:border-amber-500/50 transition-colors group"
                    >
                      <Award className="h-8 w-8 text-amber-500 mb-3 group-hover:scale-110 transition-transform" />
                      <h4 className="font-semibold mb-1">{award.title}</h4>
                      <p className="text-sm text-muted-foreground">{award.organization}</p>
                      <p className="text-xs text-muted-foreground mt-1">{award.year}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* CTA */}
              <section className="text-center pt-8">
                <p className="text-muted-foreground mb-6">
                  Interested in collaborating or learning more about my work?
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Button asChild size="lg">
                    <Link to="/publications">
                      View Publications
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link to="/projects">View Projects</Link>
                  </Button>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}