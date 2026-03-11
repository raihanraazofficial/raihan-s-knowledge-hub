import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Download, GraduationCap, Briefcase, Award, Code, Wrench, ArrowRight, BookOpen, ExternalLink, Mail, Phone, MapPin, Linkedin, Github, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import ReactMarkdown from 'react-markdown';
import { useToast } from '@/hooks/use-toast';
import profilePhoto from '@/assets/profile-photo.jpg';
import SEOHead from '@/components/SEOHead';

export default function CV() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const cvRef = useRef<HTMLDivElement>(null);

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

  const handleDownloadPDF = () => {
    toast({
      title: "Preparing PDF...",
      description: "Your CV will download shortly.",
    });
    window.print();
  };

  const education = [
    {
      degree: "Master of Science (M.Sc.) in Electrical and Electronic Engineering",
      institution: "American International University-Bangladesh (AIUB)",
      period: "Sep 2023 - Jun 2025",
      cgpa: "3.97/4.00",
      description: "Specialized in Power Systems and AI/ML applications in electrical engineering.",
      current: false,
    },
    {
      degree: "Bachelor of Science (B.Sc.) in Electrical and Electronic Engineering",
      institution: "American International University-Bangladesh (AIUB)",
      period: "Sep 2019 - May 2023",
      cgpa: "3.98/4.00",
      description: "Graduated Summa Cum Laude (Gold Medal) with Highest Distinction. Dean's List Honors for Academic Excellence. Best Capstone Project Award for Deep Learning Based ATM-Booth Security System.",
      current: false,
    },
    {
      degree: "Higher Secondary Certificate (HSC) - Science",
      institution: "Milestone College",
      period: "Jun 2016 - Apr 2018",
      cgpa: "4.75/5.00",
      description: "Completed higher secondary education with distinction in Science group.",
      current: false,
    },
    {
      degree: "Secondary School Certificate (SSC) - Science",
      institution: "Sonagazi Md. Saber Model Pilot High School",
      period: "Jan 2011 - Mar 2016",
      cgpa: "5.00/5.00",
      description: "Achieved Golden GPA 5.00 with highest distinction.",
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
      company: "8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory",
      period: "2025 - Present",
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
        "TARERAP Project under SREDA financed by World Bank",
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
      program: "8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory",
      tool: "DIgSILENT PowerFactory",
      description: "Teaching advanced power system analysis techniques using industry-standard simulation software.",
      current: true,
    },
  ];

  const skills = {
    "Power System Tools": { items: ["DIgSILENT PowerFactory", "PSCAD", "ETAP", "Simulink", "PSpice"], level: 95 },
    "Programming & AI/ML": { items: ["Python", "TensorFlow", "PyTorch", "MATLAB", "Scikit-learn", "Keras"], level: 90 },
    "Networking (CCNA)": { items: ["Routing & Switching", "Network Security", "TCP/IP", "Cisco IOS"], level: 85 },
    "Other Skills": { items: ["PLC Programming", "SCADA", "Research Writing", "LaTeX", "Git", "Data Analysis"], level: 88 },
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
              <Button size="lg" onClick={handleDownloadPDF}>
                <Download className="mr-2 h-5 w-5" />
                Download PDF
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20">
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
      {/* Printable CV Content */}
      <div ref={cvRef} className="print:p-8">
        {/* Hero Section */}
        <section className="py-16 md:py-20 bg-gradient-to-br from-background via-background to-muted/30 print:py-4 print:bg-white">
          <div className="container">
            <div className="max-w-6xl mx-auto">
              <div className="grid lg:grid-cols-3 gap-8 items-start">
                {/* Sidebar Profile Card */}
                <div className="lg:sticky lg:top-24 print:static">
                  <Card className="overflow-hidden border-2 border-primary/10 shadow-xl">
                    <div className="h-24 bg-gradient-to-r from-primary via-primary/80 to-amber-500" />
                    <CardContent className="pt-0 pb-6 -mt-12 text-center">
                      <div className="w-24 h-24 rounded-full border-4 border-background mx-auto mb-4 overflow-hidden shadow-lg">
                        <img 
                          src={profilePhoto} 
                          alt="Raihan Uddin" 
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h2 className="text-xl font-bold font-serif mb-1">Raihan Uddin (Raaz)</h2>
                      <p className="text-primary font-medium mb-4">Research Assistant at BRAC University</p>
                      
                      <div className="space-y-3 text-sm text-left px-4">
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <Mail className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate">uddin.raihan@bracu.ac.bd</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <Phone className="h-4 w-4 text-primary shrink-0" />
                          <span>+880 1970-736970</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <MapPin className="h-4 w-4 text-primary shrink-0" />
                          <span>Dhaka, Bangladesh</span>
                        </div>
                      </div>

                      <div className="flex justify-center gap-3 mt-6">
                        <a href="https://www.linkedin.com/in/raihan-raaz/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-muted hover:bg-primary/10 transition-colors">
                          <Linkedin className="h-4 w-4 text-primary" />
                        </a>
                        <a href="https://github.com/raihan-raaz" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-muted hover:bg-primary/10 transition-colors">
                          <Github className="h-4 w-4 text-primary" />
                        </a>
                        <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-muted hover:bg-primary/10 transition-colors">
                          <GraduationCap className="h-4 w-4 text-primary" />
                        </a>
                      </div>

                      <Button size="lg" className="w-full mt-6 print:hidden" onClick={handleDownloadPDF}>
                        <Printer className="mr-2 h-4 w-4" />
                        Download PDF
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-2 space-y-12">
                  {/* Header - Only on Print */}
                  <div className="hidden print:block text-center mb-8">
                    <h1 className="text-3xl font-bold">Raihan Uddin (Raaz)</h1>
                    <p className="text-lg">Research Assistant at BRAC University</p>
                  </div>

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
                        <div className="flex items-center gap-4 mb-6">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20 print:bg-gray-100">
                            <GraduationCap className="h-6 w-6 text-primary" />
                          </div>
                          <h2 className="text-2xl font-bold font-serif">Education</h2>
                        </div>
                        
                        <div className="space-y-4">
                          {education.map((edu, index) => (
                            <div 
                              key={index}
                              className="relative pl-6 pb-4 border-l-2 border-primary/20 last:border-l-0 last:pb-0 hover:border-primary/50 transition-colors print:border-gray-300"
                            >
                              <div className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-gradient-to-br from-primary to-amber-500 print:bg-gray-500" />
                              
                              <Card className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card to-muted/30 print:shadow-none print:bg-white">
                                <CardContent className="p-5">
                                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                    <h3 className="font-semibold text-base leading-tight">{edu.degree}</h3>
                                    <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-white border-0 font-semibold print:bg-gray-200 print:text-gray-800">
                                      {edu.cgpa}
                                    </Badge>
                                  </div>
                                  <p className="text-primary font-medium text-sm mb-1">{edu.institution}</p>
                                  <p className="text-xs text-muted-foreground mb-2">{edu.period}</p>
                                  <p className="text-sm text-muted-foreground">{edu.description}</p>
                                </CardContent>
                              </Card>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Experience */}
                      <section>
                        <div className="flex items-center gap-4 mb-6">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20 print:bg-gray-100">
                            <Briefcase className="h-6 w-6 text-primary" />
                          </div>
                          <h2 className="text-2xl font-bold font-serif">Experience</h2>
                        </div>
                        
                        <div className="space-y-4">
                          {experience.map((exp, index) => (
                            <div 
                              key={index}
                              className={`relative pl-6 pb-4 border-l-2 last:border-l-0 last:pb-0 transition-colors ${exp.current ? 'border-green-500/50' : 'border-primary/20'} print:border-gray-300`}
                            >
                              <div className={`absolute -left-2 top-0 h-4 w-4 rounded-full ${exp.current ? 'bg-green-500 animate-pulse' : 'bg-gradient-to-br from-primary to-amber-500'} print:bg-gray-500 print:animate-none`} />
                              
                              <Card className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card to-muted/30 print:shadow-none print:bg-white">
                                <CardContent className="p-5">
                                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                    <h3 className="font-semibold text-base">{exp.title}</h3>
                                    {exp.current && <Badge className="bg-green-500 text-white border-0 print:bg-gray-200 print:text-gray-800">Current</Badge>}
                                  </div>
                                  <p className="text-primary font-medium text-sm mb-1">{exp.company}</p>
                                  <p className="text-xs text-muted-foreground mb-3">{exp.period}</p>
                                  <ul className="space-y-1.5">
                                    {exp.responsibilities.map((item, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <div className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0 print:bg-gray-500" />
                                        {item}
                                      </li>
                                    ))}
                                  </ul>
                                </CardContent>
                              </Card>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Teaching */}
                      <section>
                        <div className="flex items-center gap-4 mb-6">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20 print:bg-gray-100">
                            <BookOpen className="h-6 w-6 text-primary" />
                          </div>
                          <h2 className="text-2xl font-bold font-serif">Teaching</h2>
                        </div>
                        
                        <div className="space-y-4">
                          {teaching.map((item, index) => (
                            <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card to-muted/30 print:shadow-none print:bg-white">
                              <CardContent className="p-5">
                                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                  <h3 className="font-semibold text-base">{item.title}</h3>
                                  <div className="flex items-center gap-2">
                                    {item.current && <Badge className="bg-green-500 text-white border-0 print:bg-gray-200 print:text-gray-800">Current</Badge>}
                                    <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400 print:border-gray-300 print:text-gray-700">
                                      {item.tool}
                                    </Badge>
                                  </div>
                                </div>
                                <p className="text-primary font-medium text-sm mb-2">{item.program}</p>
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </section>

                      {/* Skills with Progress Bars */}
                      <section>
                        <div className="flex items-center gap-4 mb-6">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20 print:bg-gray-100">
                            <Code className="h-6 w-6 text-primary" />
                          </div>
                          <h2 className="text-2xl font-bold font-serif">Technical Skills</h2>
                        </div>
                        
                        <div className="grid gap-4">
                          {Object.entries(skills).map(([category, { items, level }]) => (
                            <Card key={category} className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card to-muted/30 print:shadow-none print:bg-white">
                              <CardContent className="p-5">
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="font-semibold flex items-center gap-2 text-sm">
                                    <Wrench className="h-4 w-4 text-primary" />
                                    {category}
                                  </h4>
                                  <span className="text-xs text-muted-foreground font-medium">{level}%</span>
                                </div>
                                <Progress value={level} className="h-2 mb-3" />
                                <div className="flex flex-wrap gap-1.5">
                                  {items.map((skill) => (
                                    <Badge 
                                      key={skill} 
                                      variant="secondary"
                                      className="text-xs hover:bg-primary hover:text-primary-foreground transition-colors print:bg-gray-100"
                                    >
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </section>

                      {/* Certifications */}
                      <section>
                        <div className="flex items-center gap-4 mb-6">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20 print:bg-gray-100">
                            <Award className="h-6 w-6 text-primary" />
                          </div>
                          <h2 className="text-2xl font-bold font-serif">Certifications</h2>
                        </div>
                        
                        <div className="grid sm:grid-cols-2 gap-3">
                          {certifications.map((cert, index) => (
                            <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br from-card to-muted/30 print:shadow-none print:bg-white">
                              <CardContent className="p-4 flex items-start gap-3">
                                <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500/20 to-amber-600/10 print:bg-gray-100">
                                  <Award className="h-4 w-4 text-amber-500 print:text-gray-600" />
                                </div>
                                <div>
                                  <h4 className="font-medium text-sm mb-0.5">{cert.title}</h4>
                                  <p className="text-xs text-muted-foreground">{cert.organization} • {cert.year}</p>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </section>

                      {/* Awards */}
                      <section>
                        <div className="flex items-center gap-4 mb-6">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/20 print:bg-gray-100">
                            <Award className="h-6 w-6 text-amber-500" />
                          </div>
                          <h2 className="text-2xl font-bold font-serif">Awards & Achievements</h2>
                        </div>
                        
                        <div className="grid sm:grid-cols-2 gap-4">
                          {awards.map((award, index) => (
                            <Card key={index} className="border-0 shadow-sm hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-amber-500/5 via-card to-amber-500/10 border-amber-500/10 hover:border-amber-500/30 group print:shadow-none print:bg-white">
                              <CardContent className="p-5">
                                <Award className="h-8 w-8 text-amber-500 mb-3 group-hover:scale-110 transition-transform print:text-gray-600" />
                                <h4 className="font-semibold mb-1">{award.title}</h4>
                                <p className="text-sm text-primary mb-1">{award.organization} • {award.year}</p>
                                <p className="text-sm text-muted-foreground">{award.description}</p>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </section>

                      {/* CTA - Hidden in Print */}
                      <section className="text-center pt-8 print:hidden">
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
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
