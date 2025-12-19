import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, Brain, Cpu, BookOpen } from 'lucide-react';

export default function About() {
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
    'Research Writing', 'Circuit Design'
  ];

  return (
    <Layout>
      {/* Hero */}
      <section className="hero-gradient text-primary-foreground py-16 md:py-24">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">About Me</h1>
            <p className="text-xl opacity-90">
              Researcher | Educator | EEE Professional
            </p>
          </div>
        </div>
      </section>

      {/* Biography */}
      <section className="py-16">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8">Biography</h2>
            <div className="prose prose-lg max-w-none text-muted-foreground space-y-4">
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
                predict, optimize, and manage electrical grids more efficiently. This includes work 
                on load forecasting, fault detection, and renewable energy integration using advanced 
                machine learning algorithms.
              </p>
              <p>
                Beyond research, I am committed to education and knowledge sharing. I believe that 
                accessible education is key to advancing technology in developing nations like Bangladesh. 
                Through this platform, I share my knowledge, research findings, and educational resources 
                with the broader community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Research Interests */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center">Research Interests</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="shadow-card">
                <CardHeader>
                  <Zap className="h-8 w-8 text-primary mb-2" />
                  <CardTitle>Power Systems</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Analysis, optimization, and control of modern electrical power systems 
                    with focus on smart grid technologies and renewable energy integration.
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <Brain className="h-8 w-8 text-primary mb-2" />
                  <CardTitle>Artificial Intelligence</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Application of AI techniques including deep learning, neural networks, 
                    and optimization algorithms to engineering problems.
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <Cpu className="h-8 w-8 text-primary mb-2" />
                  <CardTitle>Machine Learning</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Development of predictive models for energy forecasting, fault detection, 
                    and system optimization using ML techniques.
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-card">
                <CardHeader>
                  <BookOpen className="h-8 w-8 text-primary mb-2" />
                  <CardTitle>Education</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Creating accessible educational content and resources to help students 
                    and professionals learn EEE and AI concepts.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Skills & Expertise */}
      <section className="py-16">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center">Skills & Expertise</h2>
            <div className="flex flex-wrap gap-3 justify-center">
              {skills.map((skill) => (
                <Badge key={skill} variant="secondary" className="px-4 py-2 text-sm">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Research Areas List */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-8 text-center">Focus Areas</h2>
            <ul className="grid md:grid-cols-2 gap-4">
              {researchInterests.map((interest) => (
                <li key={interest} className="flex items-center gap-3 text-muted-foreground">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  {interest}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </Layout>
  );
}