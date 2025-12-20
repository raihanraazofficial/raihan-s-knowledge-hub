import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, GraduationCap, Briefcase, Award, Code, Wrench, ArrowRight, BookOpen, ExternalLink } from 'lucide-react';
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
      degree: "Master of Science (M.Sc.) in Electrical and Electronic Engineering",
      institution: "American International University-Bangladesh (AIUB)",
      period: "July 2025",
      cgpa: "3.XX/4.00",
      description: "Specialized in Power Systems and AI/ML applications in electrical engineering.",
      current: false,
    },
    {
      degree: "Bachelor of Science (B.Sc.) in Electrical and Electronic Engineering",
      institution: "American International University-Bangladesh (AIUB)",
      period: "July 2023",
      cgpa: "3.XX/4.00",
      description: "Graduated with Dean's List Honors for Academic Excellence. Best Capstone Project Award for Deep Learning Based ATM-Booth Security System.",
      current: false,
    },
  ];

  const experience = [
    {
      title: "Research Assistant",
      company: "BRAC University",
      period: "July 2025 - Present",
      responsibilities: [
        "Conducting research on power systems and renewable energy integration",
        "Working with advanced simulation tools for power system analysis",
        "Collaborating with faculty on research publications and projects",
      ],
      current: true,
    },
    {
      title: "Instructor",
      company: "8-Weeks Skill Development Program in Advanced Power System Analysis",
      period: "2024 - Present",
      responsibilities: [
        "Teaching Advanced Power System Analysis using DIgSILENT PowerFactory",
        "Developing course materials and hands-on exercises",
        "Empowering students with industry-standard simulation tools",
      ],
      current: true,
    },
    {
      title: "Research Associate",
      company: "Institute of Water Modelling (IWM)",
      period: "April 2025 - July 2025",
      responsibilities: [
        "TARERAP Project under Asian Development Bank (ADB)",
        "Technical Assistance for Renewable Energy Resource Assessment",
        "Power Sector Planning in Bangladesh - data analysis and modeling",
      ],
      current: false,
    },
    {
      title: "Research Assistant",
      company: "American International University-Bangladesh (AIUB)",
      period: "July 2024 - January 2025",
      responsibilities: [
        "Research under Dr. Shameem Ahmad (now Associate Professor at BRAC University)",
        "AI/ML applications in power systems optimization",
        "Published research papers on deep learning applications",
      ],
      current: false,
    },
    {
      title: "Engineer Intern",
      company: "Dhaka Electric Supply Company (DESCO)",
      period: "May 2023 - June 2023",
      responsibilities: [
        "Practical experience in power distribution systems",
        "Grid operations and maintenance procedures",
        "Electrical engineering applications in real-world scenarios",
      ],
      current: false,
    },
  ];

  const teaching = [
    {
      title: "Instructor",
      program: "8-Weeks Skill Development Program in Advanced Power System Analysis",
      tool: "DIgSILENT PowerFactory",
      description: "Teaching advanced power system analysis techniques using industry-standard simulation software.",
      current: true,
    },
  ];

  const skills = {
    "Power System Tools": ["DIgSILENT PowerFactory", "PSCAD", "ETAP", "Simulink", "PSpice"],
    "Programming & AI/ML": ["Python", "TensorFlow", "PyTorch", "MATLAB", "Scikit-learn", "Keras"],
    "Networking (CCNA)": ["Routing & Switching", "Network Security", "TCP/IP", "Cisco IOS"],
    "Other Skills": ["PLC Programming", "SCADA", "Research Writing", "LaTeX", "Git", "Data Analysis"],
  };

  const certifications = [
    { title: "CCNA: Introduction to Networks", organization: "Cisco", year: "2024" },
    { title: "CCNA: Switching, Routing, and Wireless Essentials", organization: "Cisco", year: "2024" },
    { title: "CCNA: Enterprise Networking, Security, and Automation", organization: "Cisco", year: "2024" },
    { title: "PSCAD Power System Simulation", organization: "Manitoba Hydro", year: "2024" },
    { title: "Research Methodology", organization: "AIUB", year: "2024" },
    { title: "DIgSILENT PowerFactory", organization: "Professional Training", year: "2024" },
  ];

  const awards = [
    { title: "Dean's List Honors", organization: "AIUB", year: "2023", description: "For Academic Excellence" },
    { title: "Dean's Award - Best Capstone Project", organization: "AIUB", year: "2023", description: "Deep Learning Based ATM-Booth Security System" },
    { title: "Summa-Cum Laude (Gold Medalist)", organization: "AIUB", year: "2023", description: "Highest Distinction for High CGPA" },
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
                Raihan Uddin (Raaz) - Research Assistant at BRAC University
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
            <p className="text-xl text-muted-foreground mb-2">
              Raihan Uddin (Raaz)
            </p>
            <p className="text-lg text-primary mb-8">
              Research Assistant at BRAC University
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
                      className={`relative pl-8 pb-6 ${index !== education.length - 1 ? 'border-l-2' : ''} border-border`}
                    >
                      {/* Timeline Dot */}
                      <div className="absolute -left-2.5 top-0 h-5 w-5 rounded-full border-4 bg-amber-500 border-amber-500/20" />
                      
                      <div className="p-6 rounded-2xl bg-muted/50 border border-border hover:border-primary/30 transition-colors">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-semibold text-lg">{edu.degree}</h3>
                        </div>
                        <p className="text-primary font-medium mb-1">{edu.institution}</p>
                        <div className="flex items-center gap-3 mb-3">
                          <p className="text-sm text-muted-foreground">{edu.period}</p>
                          {edu.cgpa && (
                            <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                              CGPA: {edu.cgpa}
                            </Badge>
                          )}
                        </div>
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

              {/* Teaching */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Teaching</h2>
                </div>
                
                <div className="space-y-4">
                  {teaching.map((item, index) => (
                    <div 
                      key={index}
                      className="p-6 rounded-2xl bg-muted/50 border border-border hover:border-primary/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <h3 className="font-semibold text-lg">{item.title}</h3>
                        <div className="flex items-center gap-2">
                          {item.current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
                          <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                            {item.tool}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-primary font-medium mb-2">{item.program}</p>
                      <p className="text-muted-foreground">{item.description}</p>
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

              {/* Certifications */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <Award className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Certifications</h2>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  {certifications.map((cert, index) => (
                    <div 
                      key={index}
                      className="p-4 rounded-xl bg-muted/50 border border-border hover:border-primary/30 transition-colors flex items-start gap-4"
                    >
                      <div className="p-2 rounded-lg bg-amber-500/10">
                        <Award className="h-5 w-5 text-amber-500" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm mb-1">{cert.title}</h4>
                        <p className="text-xs text-muted-foreground">{cert.organization} • {cert.year}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Awards */}
              <section>
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 rounded-xl bg-amber-500/10">
                    <Award className="h-6 w-6 text-amber-500" />
                  </div>
                  <h2 className="text-3xl font-bold font-serif">Awards & Achievements</h2>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  {awards.map((award, index) => (
                    <div 
                      key={index}
                      className="p-6 rounded-2xl bg-gradient-to-br from-amber-500/10 to-amber-500/5 border border-amber-500/20 hover:border-amber-500/50 transition-colors group"
                    >
                      <Award className="h-8 w-8 text-amber-500 mb-3 group-hover:scale-110 transition-transform" />
                      <h4 className="font-semibold mb-1">{award.title}</h4>
                      <p className="text-sm text-primary mb-1">{award.organization} • {award.year}</p>
                      <p className="text-sm text-muted-foreground">{award.description}</p>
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
                  <Button asChild variant="outline" size="lg">
                    <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" target="_blank" rel="noopener noreferrer">
                      <GraduationCap className="mr-2 h-4 w-4" />
                      Google Scholar
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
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
