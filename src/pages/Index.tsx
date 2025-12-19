import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, BookOpen, Briefcase, GraduationCap, Mail, Zap, Calendar, Clock, ExternalLink } from 'lucide-react';

export default function Index() {
  const featuredProjects = [
    {
      title: 'AI-Powered Load Forecasting',
      description: 'Deep learning models for accurate energy demand prediction in smart grids.',
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop',
      tags: ['Python', 'TensorFlow', 'Power Systems'],
      slug: 'ai-load-forecasting'
    },
    {
      title: 'Smart Grid Optimization',
      description: 'Optimization algorithms for efficient power distribution and loss reduction.',
      image: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&h=600&fit=crop',
      tags: ['MATLAB', 'Optimization', 'Smart Grid'],
      slug: 'smart-grid-optimization'
    },
  ];

  const stats = [
    { value: '10+', label: 'Publications' },
    { value: '5+', label: 'Projects' },
    { value: '100+', label: 'Citations' },
  ];

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative py-24 md:py-36 bg-background overflow-hidden">
        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.05)_0%,transparent_50%)]" />
        
        <div className="container relative">
          <div className="max-w-4xl mx-auto text-center">
            {/* Accent Line */}
            <div className="w-16 h-1 bg-amber-500 mx-auto mb-8" />
            
            {/* Name */}
            <h1 className="text-5xl md:text-7xl font-bold mb-6 font-serif text-foreground">
              Raihan Raaz
            </h1>
            
            {/* Title */}
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 font-light">
              EEE Researcher • AI/ML Enthusiast • Power Systems Expert
            </p>
            
            {/* Description */}
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Exploring the intersection of Electrical Engineering, Artificial Intelligence, 
              and Machine Learning to solve real-world problems in power systems.
            </p>
            
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="text-base">
                <Link to="/about">
                  Learn More
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-base">
                <Link to="/publications">View Publications</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container">
          <div className="flex flex-wrap justify-center gap-12 md:gap-24">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl font-bold font-serif">{stat.value}</div>
                <div className="text-primary-foreground/70 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Summary */}
      <section className="py-20 md:py-28">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                {/* Section Header */}
                <div className="w-12 h-1 bg-amber-500 mb-6" />
                <h2 className="text-4xl md:text-5xl font-bold font-serif mb-6">
                  About Me
                </h2>
                <p className="text-muted-foreground text-lg leading-relaxed mb-6">
                  I am a passionate researcher in Electrical and Electronic Engineering with 
                  a focus on AI/ML applications in power systems. My work bridges theoretical 
                  research with practical implementations to create innovative solutions for 
                  energy challenges.
                </p>
                <p className="text-muted-foreground text-lg leading-relaxed mb-8">
                  Based in Bangladesh, I am committed to advancing technology and education 
                  in my field while contributing to the global research community.
                </p>
                <Button asChild variant="outline" size="lg">
                  <Link to="/cv">
                    View Full CV
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
              
              {/* Feature Cards */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: GraduationCap, title: 'Education', desc: 'BSc in EEE' },
                  { icon: Briefcase, title: 'Research', desc: 'AI in Power Systems' },
                  { icon: BookOpen, title: 'Publications', desc: 'Peer-reviewed journals' },
                  { icon: Zap, title: 'Focus', desc: 'Smart Grid Tech' },
                ].map((item, index) => (
                  <div 
                    key={index}
                    className="p-6 rounded-2xl bg-muted/50 border border-border hover:border-primary/30 transition-colors"
                  >
                    <item.icon className="h-8 w-8 text-primary mb-3" />
                    <h4 className="font-semibold mb-1">{item.title}</h4>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            {/* Section Header */}
            <div className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl md:text-5xl font-bold font-serif mb-4">Featured Projects</h2>
              <p className="text-muted-foreground text-lg">Recent work in AI and Power Systems</p>
            </div>
            
            {/* Project Cards */}
            <div className="grid md:grid-cols-2 gap-6 mb-10">
              {featuredProjects.map((project, index) => (
                <Link 
                  key={index}
                  to={`/projects/${project.slug}`}
                  className="group relative block overflow-hidden rounded-2xl bg-slate-800"
                >
                  {/* Background Image */}
                  <div className="absolute inset-0">
                    <img 
                      src={project.image}
                      alt={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/70 to-transparent" />
                  </div>
                  
                  {/* Content */}
                  <div className="relative flex flex-col justify-end p-6 min-h-[320px]">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {project.tags.map((tag, i) => (
                        <Badge key={i} variant="secondary" className="bg-white/10 text-white border-0 text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-amber-300 transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-slate-300 text-sm">{project.description}</p>
                    
                    <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ArrowRight className="h-6 w-6 text-amber-400" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            
            <div className="text-center">
              <Button asChild variant="outline" size="lg">
                <Link to="/projects">
                  View All Projects
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Sections */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl md:text-5xl font-bold font-serif">Explore</h2>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Publications',
                  description: 'Peer-reviewed research papers and conference proceedings',
                  link: '/publications',
                  icon: BookOpen,
                },
                {
                  title: 'Blog',
                  description: 'Insights, tutorials, and thoughts on engineering and AI',
                  link: '/blog',
                  icon: Zap,
                },
                {
                  title: 'CV',
                  description: 'Academic background, skills, and professional experience',
                  link: '/cv',
                  icon: Briefcase,
                },
              ].map((item, index) => (
                <Link
                  key={index}
                  to={item.link}
                  className="group p-8 rounded-2xl border border-border bg-card hover:border-primary/30 hover:shadow-lg transition-all duration-300"
                >
                  <item.icon className="h-10 w-10 text-primary mb-4" />
                  <h3 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-muted-foreground text-sm mb-4">{item.description}</p>
                  <span className="text-primary text-sm font-medium flex items-center gap-1">
                    Explore
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter CTA */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="relative overflow-hidden rounded-3xl bg-primary p-10 md:p-16 text-primary-foreground">
              {/* Background Pattern */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,hsl(var(--primary-foreground)/0.1)_0%,transparent_50%)]" />
              
              <div className="relative text-center">
                <Mail className="h-12 w-12 mx-auto mb-6 opacity-80" />
                <h2 className="text-3xl md:text-4xl font-bold font-serif mb-4">Stay Updated</h2>
                <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
                  Subscribe to receive updates on new publications, blog posts, and research.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    className="flex-1 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-primary-foreground placeholder:text-primary-foreground/60 focus:outline-none focus:ring-2 focus:ring-white/30"
                  />
                  <Button variant="secondary" size="lg" className="shrink-0">
                    Subscribe
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
