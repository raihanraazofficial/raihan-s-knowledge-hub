import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { GraduationCap, Briefcase, Award, Code, Wrench, ArrowRight, BookOpen, Mail, Phone, MapPin, Linkedin, Github, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import profilePhoto from '@/assets/profile-photo.jpg';
import SEOHead from '@/components/SEOHead';

export default function CV() {
  const { toast } = useToast();
  const cvRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = () => {
    toast({ title: "Preparing PDF...", description: "Your CV will download shortly." });
    window.print();
  };

  const { data: education = [], isLoading } = useQuery({
    queryKey: ['profile-education'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_education').select('*').order('order_index');
      return data || [];
    },
  });

  const { data: experiences = [] } = useQuery({
    queryKey: ['profile-experiences-cv'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_experiences').select('*').eq('show_on_cv', true).order('order_index');
      return data || [];
    },
  });

  const { data: teaching = [] } = useQuery({
    queryKey: ['profile-teaching'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_teaching').select('*').order('order_index');
      return data || [];
    },
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['profile-skills-cv'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_skills').select('*').eq('show_on_cv', true).order('order_index');
      return data || [];
    },
  });

  const { data: certifications = [] } = useQuery({
    queryKey: ['profile-certifications'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_certifications').select('*').order('order_index');
      return data || [];
    },
  });

  const { data: awards = [] } = useQuery({
    queryKey: ['profile-awards-cv'],
    queryFn: async () => {
      const { data } = await supabase.from('profile_awards').select('*').order('order_index');
      return data || [];
    },
  });

  // Group skills by category
  const skillsByCategory = skills.reduce((acc: Record<string, { items: string[]; level: number }>, skill: any) => {
    if (!acc[skill.category]) {
      acc[skill.category] = { items: [], level: skill.proficiency_level };
    }
    acc[skill.category].items.push(skill.name);
    return acc;
  }, {});

  return (
    <Layout>
      <SEOHead title="CV - Raihan Raaz" description="Curriculum Vitae of Raihan Raaz" />
      <div ref={cvRef} className="print:p-8">
        <section className="py-16 md:py-20 bg-gradient-to-br from-background via-background to-muted/30 print:py-4 print:bg-white">
          <div className="container">
            <div className="max-w-6xl mx-auto">
              <div className="grid lg:grid-cols-3 gap-8 items-start">
                {/* Sidebar */}
                <div className="lg:sticky lg:top-24 print:static">
                  <Card className="overflow-hidden border-2 border-primary/10 shadow-xl">
                    <div className="h-24 bg-gradient-to-r from-primary via-primary/80 to-amber-500" />
                    <CardContent className="pt-0 pb-6 -mt-12 text-center">
                      <div className="w-24 h-24 rounded-full border-4 border-background mx-auto mb-4 overflow-hidden shadow-lg">
                        <img src={profilePhoto} alt="Raihan Uddin" className="w-full h-full object-cover" />
                      </div>
                      <h2 className="text-xl font-bold font-serif mb-1">Raihan Uddin (Raaz)</h2>
                      <p className="text-primary font-medium mb-4">Research Assistant at BRAC University</p>
                      <div className="space-y-3 text-sm text-left px-4">
                        <div className="flex items-center gap-3 text-muted-foreground"><Mail className="h-4 w-4 text-primary shrink-0" /><span className="truncate">uddin.raihan@bracu.ac.bd</span></div>
                        <div className="flex items-center gap-3 text-muted-foreground"><Phone className="h-4 w-4 text-primary shrink-0" /><span>+880 1970-736970</span></div>
                        <div className="flex items-center gap-3 text-muted-foreground"><MapPin className="h-4 w-4 text-primary shrink-0" /><span>Dhaka, Bangladesh</span></div>
                      </div>
                      <div className="flex justify-center gap-3 mt-6">
                        <a href="https://www.linkedin.com/in/raihanraazofficial/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-muted hover:bg-primary/10 transition-colors"><Linkedin className="h-4 w-4 text-primary" /></a>
                        <a href="https://github.com/raihanraazofficial" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-muted hover:bg-primary/10 transition-colors"><Github className="h-4 w-4 text-primary" /></a>
                        <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-muted hover:bg-primary/10 transition-colors"><GraduationCap className="h-4 w-4 text-primary" /></a>
                      </div>
                      <Button size="lg" className="w-full mt-6 print:hidden" onClick={handleDownloadPDF}><Printer className="mr-2 h-4 w-4" />Download PDF</Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-2 space-y-12">
                  <div className="hidden print:block text-center mb-8">
                    <h1 className="text-3xl font-bold">Raihan Uddin (Raaz)</h1>
                    <p className="text-lg">Research Assistant at BRAC University</p>
                  </div>

                  {isLoading ? (
                    <div className="space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-32 w-full" /></div>
                  ) : (
                    <>
                      {/* Education */}
                      {education.length > 0 && (
                        <section>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20"><GraduationCap className="h-6 w-6 text-primary" /></div>
                            <h2 className="text-2xl font-bold font-serif">Education</h2>
                          </div>
                          <div className="space-y-4">
                            {education.map((edu: any) => (
                              <div key={edu.id} className="relative pl-6 pb-4 border-l-2 border-primary/20 last:border-l-0 last:pb-0">
                                <div className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-gradient-to-br from-primary to-amber-500" />
                                <Card className="border-0 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-card to-muted/30">
                                  <CardContent className="p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                      <h3 className="font-semibold text-base leading-tight">{edu.degree}</h3>
                                      {edu.cgpa && <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-white border-0 font-semibold">{edu.cgpa}</Badge>}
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
                      )}

                      {/* Experience */}
                      {experiences.length > 0 && (
                        <section>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20"><Briefcase className="h-6 w-6 text-primary" /></div>
                            <h2 className="text-2xl font-bold font-serif">Experience</h2>
                          </div>
                          <div className="space-y-4">
                            {experiences.map((exp: any) => (
                              <div key={exp.id} className={`relative pl-6 pb-4 border-l-2 last:border-l-0 last:pb-0 ${exp.is_current ? 'border-green-500/50' : 'border-primary/20'}`}>
                                <div className={`absolute -left-2 top-0 h-4 w-4 rounded-full ${exp.is_current ? 'bg-green-500 animate-pulse' : 'bg-gradient-to-br from-primary to-amber-500'}`} />
                                <Card className="border-0 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-card to-muted/30">
                                  <CardContent className="p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                      <h3 className="font-semibold text-base">{exp.title}</h3>
                                      {exp.is_current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
                                    </div>
                                    <p className="text-primary font-medium text-sm mb-1">{exp.organization}</p>
                                    <p className="text-xs text-muted-foreground mb-3">{exp.period}</p>
                                    {exp.responsibilities?.length > 0 && (
                                      <ul className="space-y-1.5">
                                        {exp.responsibilities.map((item: string, i: number) => (
                                          <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                            <div className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />{item}
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </CardContent>
                                </Card>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Teaching */}
                      {teaching.length > 0 && (
                        <section>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20"><BookOpen className="h-6 w-6 text-primary" /></div>
                            <h2 className="text-2xl font-bold font-serif">Teaching</h2>
                          </div>
                          <div className="space-y-4">
                            {teaching.map((item: any) => (
                              <Card key={item.id} className="border-0 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-card to-muted/30">
                                <CardContent className="p-5">
                                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                                    <h3 className="font-semibold text-base">{item.title}</h3>
                                    <div className="flex items-center gap-2">
                                      {item.is_current && <Badge className="bg-green-500 text-white border-0">Current</Badge>}
                                      {item.tool && <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">{item.tool}</Badge>}
                                    </div>
                                  </div>
                                  <p className="text-primary font-medium text-sm mb-2">{item.program}</p>
                                  <p className="text-sm text-muted-foreground">{item.description}</p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Skills */}
                      {Object.keys(skillsByCategory).length > 0 && (
                        <section>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20"><Code className="h-6 w-6 text-primary" /></div>
                            <h2 className="text-2xl font-bold font-serif">Technical Skills</h2>
                          </div>
                          <div className="grid gap-4">
                            {Object.entries(skillsByCategory).map(([category, { items, level }]) => (
                              <Card key={category} className="border-0 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-card to-muted/30">
                                <CardContent className="p-5">
                                  <div className="flex items-center justify-between mb-3">
                                    <h4 className="font-semibold flex items-center gap-2 text-sm"><Wrench className="h-4 w-4 text-primary" />{category}</h4>
                                    <span className="text-xs text-muted-foreground font-medium">{level}%</span>
                                  </div>
                                  <Progress value={level} className="h-2 mb-3" />
                                  <div className="flex flex-wrap gap-1.5">
                                    {items.map((skill) => (
                                      <Badge key={skill} variant="secondary" className="text-xs hover:bg-primary hover:text-primary-foreground transition-colors">{skill}</Badge>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Certifications */}
                      {certifications.length > 0 && (
                        <section>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-amber-500/20"><Award className="h-6 w-6 text-primary" /></div>
                            <h2 className="text-2xl font-bold font-serif">Certifications</h2>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-3">
                            {certifications.map((cert: any) => (
                              <Card key={cert.id} className="border-0 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-card to-muted/30">
                                <CardContent className="p-4 flex items-start gap-3">
                                  <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500/20 to-amber-600/10"><Award className="h-4 w-4 text-amber-500" /></div>
                                  <div>
                                    <h4 className="font-medium text-sm mb-0.5">{cert.title}</h4>
                                    <p className="text-xs text-muted-foreground">{cert.organization} • {cert.year}</p>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Awards */}
                      {awards.length > 0 && (
                        <section>
                          <div className="flex items-center gap-4 mb-6">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/20"><Award className="h-6 w-6 text-amber-500" /></div>
                            <h2 className="text-2xl font-bold font-serif">Awards & Achievements</h2>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-4">
                            {awards.map((award: any) => (
                              <Card key={award.id} className="border-0 shadow-sm hover:shadow-lg transition-all bg-gradient-to-br from-amber-500/5 via-card to-amber-500/10 border-amber-500/10 hover:border-amber-500/30 group">
                                <CardContent className="p-5">
                                  <Award className="h-8 w-8 text-amber-500 mb-3 group-hover:scale-110 transition-transform" />
                                  <h4 className="font-semibold mb-1">{award.title}</h4>
                                  <p className="text-sm text-primary mb-1">{award.organization} • {award.year}</p>
                                  <p className="text-sm text-muted-foreground">{award.description}</p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* CTA */}
                      <section className="text-center pt-8 print:hidden">
                        <p className="text-muted-foreground mb-6">Interested in collaborating or learning more about my work?</p>
                        <div className="flex flex-wrap gap-4 justify-center">
                          <Button asChild size="lg"><Link to="/publications">View Publications<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                          <Button asChild variant="outline" size="lg"><Link to="/projects">View Projects</Link></Button>
                          <Button asChild variant="outline" size="lg">
                            <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" target="_blank" rel="noopener noreferrer"><GraduationCap className="mr-2 h-4 w-4" />Google Scholar</a>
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
