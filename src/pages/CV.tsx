import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, GraduationCap, Briefcase, Award, BookOpen } from 'lucide-react';

export default function CV() {
  return (
    <Layout>
      {/* Hero */}
      <section className="hero-gradient text-primary-foreground py-16 md:py-24">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Curriculum Vitae</h1>
            <p className="text-xl opacity-90 mb-6">
              Academic and Professional Background
            </p>
            <Button variant="secondary" size="lg">
              <Download className="mr-2 h-5 w-5" />
              Download PDF
            </Button>
          </div>
        </div>
      </section>

      <div className="container py-16">
        <div className="max-w-4xl mx-auto space-y-12">
          {/* Education */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <GraduationCap className="h-8 w-8 text-primary" />
              <h2 className="text-2xl font-bold">Education</h2>
            </div>
            <Card className="shadow-card">
              <CardContent className="pt-6">
                <div className="space-y-6">
                  <div className="border-l-2 border-primary pl-4">
                    <h3 className="font-semibold text-lg">Bachelor of Science in Electrical and Electronic Engineering</h3>
                    <p className="text-primary font-medium">University Name, Bangladesh</p>
                    <p className="text-muted-foreground text-sm">Expected Graduation: 2025</p>
                    <p className="text-muted-foreground mt-2">
                      Focused on power systems, control systems, and applications of AI in electrical engineering.
                    </p>
                  </div>
                  <div className="border-l-2 border-muted pl-4">
                    <h3 className="font-semibold text-lg">Higher Secondary Certificate (HSC)</h3>
                    <p className="text-primary font-medium">College Name, Bangladesh</p>
                    <p className="text-muted-foreground text-sm">Year of Completion</p>
                    <p className="text-muted-foreground mt-2">
                      Science group with focus on Physics, Chemistry, and Mathematics.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Experience */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <Briefcase className="h-8 w-8 text-primary" />
              <h2 className="text-2xl font-bold">Experience</h2>
            </div>
            <Card className="shadow-card">
              <CardContent className="pt-6">
                <div className="space-y-6">
                  <div className="border-l-2 border-primary pl-4">
                    <h3 className="font-semibold text-lg">Research Assistant</h3>
                    <p className="text-primary font-medium">Research Lab / Institution Name</p>
                    <p className="text-muted-foreground text-sm">2023 - Present</p>
                    <ul className="text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                      <li>Conducted research on AI applications in power system optimization</li>
                      <li>Developed machine learning models for energy forecasting</li>
                      <li>Published research papers in peer-reviewed journals</li>
                    </ul>
                  </div>
                  <div className="border-l-2 border-muted pl-4">
                    <h3 className="font-semibold text-lg">Teaching Assistant</h3>
                    <p className="text-primary font-medium">University Name</p>
                    <p className="text-muted-foreground text-sm">2022 - 2023</p>
                    <ul className="text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                      <li>Assisted in conducting lab sessions for circuit analysis courses</li>
                      <li>Mentored junior students in project work</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Skills */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <BookOpen className="h-8 w-8 text-primary" />
              <h2 className="text-2xl font-bold">Technical Skills</h2>
            </div>
            <Card className="shadow-card">
              <CardContent className="pt-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-3">Programming Languages</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">Python</Badge>
                      <Badge variant="secondary">MATLAB</Badge>
                      <Badge variant="secondary">C/C++</Badge>
                      <Badge variant="secondary">JavaScript</Badge>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3">AI/ML Frameworks</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">TensorFlow</Badge>
                      <Badge variant="secondary">PyTorch</Badge>
                      <Badge variant="secondary">Scikit-learn</Badge>
                      <Badge variant="secondary">Keras</Badge>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3">Engineering Tools</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">ETAP</Badge>
                      <Badge variant="secondary">Simulink</Badge>
                      <Badge variant="secondary">PSpice</Badge>
                      <Badge variant="secondary">AutoCAD</Badge>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3">Other Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">Research Writing</Badge>
                      <Badge variant="secondary">Data Analysis</Badge>
                      <Badge variant="secondary">LaTeX</Badge>
                      <Badge variant="secondary">Git</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Awards */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <Award className="h-8 w-8 text-primary" />
              <h2 className="text-2xl font-bold">Awards & Achievements</h2>
            </div>
            <Card className="shadow-card">
              <CardContent className="pt-6">
                <ul className="space-y-4">
                  <li className="border-l-2 border-primary pl-4">
                    <h4 className="font-semibold">Academic Excellence Award</h4>
                    <p className="text-muted-foreground text-sm">University Name, 2023</p>
                  </li>
                  <li className="border-l-2 border-primary pl-4">
                    <h4 className="font-semibold">Best Paper Award</h4>
                    <p className="text-muted-foreground text-sm">Conference Name, 2023</p>
                  </li>
                  <li className="border-l-2 border-primary pl-4">
                    <h4 className="font-semibold">Research Grant Recipient</h4>
                    <p className="text-muted-foreground text-sm">Funding Organization, 2022</p>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </Layout>
  );
}