import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, BookOpen, Briefcase, GraduationCap, Mail, Zap } from 'lucide-react';

export default function Index() {
  return (
    <Layout>
      {/* Hero Section */}
      <section className="hero-gradient text-primary-foreground py-20 md:py-32">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Raihan Raaz
            </h1>
            <p className="text-xl md:text-2xl opacity-90">
              EEE Researcher | AI/ML Enthusiast | Power Systems Expert
            </p>
            <p className="text-lg opacity-80 max-w-2xl mx-auto">
              Exploring the intersection of Electrical Engineering, Artificial Intelligence, 
              and Machine Learning to solve real-world problems in power systems.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button asChild size="lg" variant="secondary">
                <Link to="/about">
                  Learn More <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-transparent border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary">
                <Link to="/publications">View Publications</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* About Summary */}
      <section className="py-16 md:py-24">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                About Me
              </h2>
              <p className="text-muted-foreground text-lg leading-relaxed">
                I am a passionate researcher in Electrical and Electronic Engineering with 
                a focus on AI/ML applications in power systems. My work bridges theoretical 
                research with practical implementations to create innovative solutions for 
                energy challenges.
              </p>
              <p className="text-muted-foreground text-lg leading-relaxed">
                Based in Bangladesh, I am committed to advancing technology and education 
                in my field while contributing to the global research community.
              </p>
              <Button asChild variant="outline">
                <Link to="/cv">
                  View Full CV <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <GraduationCap className="h-8 w-8 text-primary mb-2" />
                  <CardTitle className="text-lg">Education</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">BSc in EEE from top university</p>
                </CardContent>
              </Card>
              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <Briefcase className="h-8 w-8 text-primary mb-2" />
                  <CardTitle className="text-lg">Experience</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Research & Industry projects</p>
                </CardContent>
              </Card>
              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <BookOpen className="h-8 w-8 text-primary mb-2" />
                  <CardTitle className="text-lg">Publications</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Peer-reviewed journals</p>
                </CardContent>
              </Card>
              <Card className="shadow-card">
                <CardHeader className="pb-2">
                  <Zap className="h-8 w-8 text-primary mb-2" />
                  <CardTitle className="text-lg">Focus Areas</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">AI, ML, Power Systems</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Sections */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <h2 className="text-3xl font-bold text-center mb-12">Explore</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="shadow-card hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>Projects</CardTitle>
                <CardDescription>Research and development projects</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Explore my portfolio of projects spanning AI applications, 
                  power system analysis, and machine learning implementations.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link to="/projects">View Projects</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>Blog</CardTitle>
                <CardDescription>Insights and tutorials</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Read my articles on EEE topics, AI/ML techniques, 
                  and educational content for students and professionals.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link to="/blog">Read Blog</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>Courses</CardTitle>
                <CardDescription>Learn from structured content</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Enroll in courses designed to help you master 
                  electrical engineering and AI fundamentals.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link to="/courses">Browse Courses</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Newsletter CTA */}
      <section className="py-16 md:py-24">
        <div className="container">
          <Card className="hero-gradient text-primary-foreground shadow-primary">
            <CardContent className="py-12 text-center">
              <Mail className="h-12 w-12 mx-auto mb-4 opacity-90" />
              <h2 className="text-2xl md:text-3xl font-bold mb-4">Stay Updated</h2>
              <p className="text-lg opacity-90 mb-6 max-w-xl mx-auto">
                Subscribe to receive updates on new publications, blog posts, and courses.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 px-4 py-2 rounded-md bg-primary-foreground text-foreground"
                />
                <Button variant="secondary">Subscribe</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </Layout>
  );
}