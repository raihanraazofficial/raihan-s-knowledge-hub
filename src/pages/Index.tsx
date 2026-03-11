import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Download, Sparkles, Zap, Cpu, Lightbulb, Users, ExternalLink, Github, Calendar, Clock, Star, ShoppingCart, FileText, Send } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AnimatedSection, useStaggeredAnimation } from '@/hooks/useScrollAnimation';
import { TypingText } from '@/hooks/useTypingAnimation';
import { useEffect, useState, useCallback } from 'react';
import graduationPhoto from '@/assets/graduation-photo.jpg';
import { useCart } from '@/hooks/useCart';
import SEOHead from '@/components/SEOHead';

const rotatingTexts = [
  { text: 'Raihan Raaz', article: '', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.6)' },    // amber - no article for name
  { text: 'Researcher', article: 'a', color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.6)' },    // blue
  { text: 'Engineer', article: 'an', color: '#ec4899', glow: 'rgba(236, 72, 153, 0.6)' },     // pink
  { text: 'Innovator', article: 'an', color: '#10b981', glow: 'rgba(16, 185, 129, 0.6)' },    // emerald
  { text: 'Programmer', article: 'a', color: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.6)' },    // violet
  { text: 'Educator', article: 'an', color: '#f97316', glow: 'rgba(249, 115, 22, 0.6)' },     // orange
  { text: 'Problem Solver', article: 'a', color: '#06b6d4', glow: 'rgba(6, 182, 212, 0.6)' }, // cyan
];

function RotatingTypingText() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(true);

  const current = rotatingTexts[currentIndex];
  const fullText = current.article ? `${current.article} ${current.text}` : current.text;

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (isTyping) {
      if (displayText.length < fullText.length) {
        timeout = setTimeout(() => {
          setDisplayText(fullText.slice(0, displayText.length + 1));
        }, 100);
      } else {
        timeout = setTimeout(() => {
          setIsTyping(false);
        }, 2000);
      }
    } else {
      if (displayText.length > 0) {
        timeout = setTimeout(() => {
          setDisplayText(displayText.slice(0, -1));
        }, 50);
      } else {
        setCurrentIndex((prev) => (prev + 1) % rotatingTexts.length);
        setIsTyping(true);
      }
    }

    return () => clearTimeout(timeout);
  }, [displayText, isTyping, fullText]);

  const glowStyle = {
    color: current.color,
    textShadow: `0 0 10px ${current.glow}, 0 0 20px ${current.glow}, 0 0 40px ${current.glow}`,
    transition: 'color 0.5s ease, text-shadow 0.5s ease',
  };

  return (
    <span className="italic" style={glowStyle}>
      {displayText}
      <span className="animate-pulse" style={{ color: current.color }}>|</span>
    </span>
  );
}

// Newsletter Section Component
function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch(
        `https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/subscribe-newsletter`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (data.alreadySubscribed) {
          alert('You are already subscribed!');
        } else {
          throw new Error(data.error || 'Failed to subscribe');
        }
        return;
      }

      setIsSubscribed(true);
      setEmail('');
    } catch (error: any) {
      alert(error.message || 'Failed to subscribe');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)' }}>
      <div className="container">
        <AnimatedSection className="max-w-2xl mx-auto text-center" animation="scale-in">
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 mb-6 sm:mb-8">
            <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="text-xs sm:text-sm font-medium">Join 5,000+ subscribers</span>
          </div>
          
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold font-serif mb-3 sm:mb-4 text-white">
            Stay Updated with Latest{' '}
            <span className="text-amber-400">Research & Insights</span>
          </h2>
          
          <p className="text-slate-300 text-sm sm:text-base md:text-lg mb-6 sm:mb-8 px-2">
            Get exclusive content, course discounts, and updates on my latest research delivered straight to your inbox.
          </p>
          
          {isSubscribed ? (
            <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 sm:p-6 max-w-md mx-auto">
              <p className="text-green-400 font-semibold text-base sm:text-lg mb-2">🎉 Successfully Subscribed!</p>
              <p className="text-slate-300 text-xs sm:text-sm">Check your email for a welcome message.</p>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center max-w-md mx-auto px-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="flex-1 px-4 sm:px-5 py-3 rounded-lg bg-slate-800/50 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500 transition-colors text-sm sm:text-base"
              />
              <Button 
                type="submit"
                disabled={isLoading}
                className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold px-5 sm:px-6 rounded-lg transition-transform hover:scale-105 disabled:opacity-50 text-sm sm:text-base"
              >
                {isLoading ? 'Subscribing...' : 'Subscribe'}
                <Send className="ml-2 h-3 w-3 sm:h-4 sm:w-4" />
              </Button>
            </form>
          )}
          
          <p className="text-slate-500 text-xs sm:text-sm mt-3 sm:mt-4 px-2">
            No spam, unsubscribe anytime. By subscribing, you agree to our Privacy Policy.
          </p>
        </AnimatedSection>
      </div>
    </section>
  );
}

export default function Index() {
  const queryClient = useQueryClient();
  const { addItem, isInCart } = useCart();

  // Fetch latest 5 publications with realtime
  const { data: publications = [] } = useQuery({
    queryKey: ['latest-publications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('publications')
        .select('*')
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  // Fetch featured projects with realtime
  const { data: projects = [] } = useQuery({
    queryKey: ['featured-projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  // Fetch latest blog posts with realtime
  const { data: blogPosts = [] } = useQuery({
    queryKey: ['latest-blog-posts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*, blog_categories(name)')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  // Fetch featured courses with realtime
  const { data: courses = [] } = useQuery({
    queryKey: ['featured-courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  // Fetch featured digital resources with realtime
  const { data: resources = [] } = useQuery({
    queryKey: ['featured-resources'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
  });

  // Setup realtime subscriptions
  useEffect(() => {
    const channels = [
      supabase.channel('publications-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'publications' }, () => {
          queryClient.invalidateQueries({ queryKey: ['latest-publications'] });
        }),
      supabase.channel('projects-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => {
          queryClient.invalidateQueries({ queryKey: ['featured-projects'] });
        }),
      supabase.channel('blog-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'blog_posts' }, () => {
          queryClient.invalidateQueries({ queryKey: ['latest-blog-posts'] });
        }),
      supabase.channel('courses-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, () => {
          queryClient.invalidateQueries({ queryKey: ['featured-courses'] });
        }),
      supabase.channel('resources-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'digital_resources' }, () => {
          queryClient.invalidateQueries({ queryKey: ['featured-resources'] });
        }),
    ];

    channels.forEach(channel => channel.subscribe());

    return () => {
      channels.forEach(channel => supabase.removeChannel(channel));
    };
  }, [queryClient]);

  const researchAreas = [
    { icon: Zap, title: 'Power Systems', desc: 'Research in smart grids, renewable energy integration, and power system optimization.' },
    { icon: Cpu, title: 'AI & Machine Learning', desc: 'Applying deep learning and ML techniques to solve complex engineering problems.' },
    { icon: Lightbulb, title: 'Innovation', desc: 'Developing practical solutions for real-world challenges in Bangladesh and beyond.' },
    { icon: Users, title: 'Education', desc: 'Empowering students through courses, mentorship, and knowledge sharing.' },
  ];

  // Fallback data for empty states
  const fallbackProjects = [
    {
      id: '1',
      title: 'Smart Grid Optimization System',
      description: 'AI-powered system for optimizing power distribution in smart grids...',
      featured_image: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&h=600&fit=crop',
      tags: ['Python', 'TensorFlow', 'Power Systems'],
      slug: 'smart-grid-optimization',
      is_featured: true,
    },
    {
      id: '2',
      title: 'Renewable Energy Forecasting',
      description: 'Machine learning model for predicting solar and wind energy...',
      featured_image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800&h=600&fit=crop',
      tags: ['ML', 'Data Science', 'Renewable Energy'],
      slug: 'renewable-energy-forecasting',
      is_featured: true,
    },
    {
      id: '3',
      title: 'Power System Fault Detection',
      description: 'Real-time fault detection system using deep learning for electrical...',
      featured_image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=600&fit=crop',
      tags: ['Deep Learning', 'Signal Processing', 'IoT'],
      slug: 'fault-detection',
      is_featured: false,
    },
  ];

  const fallbackBlogPosts = [
    {
      id: '1',
      title: 'Understanding Deep Learning for Power Systems',
      excerpt: 'A comprehensive guide to applying deep learning techniques in modern power systems...',
      featured_image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=600&fit=crop',
      blog_categories: { name: 'AI/ML' },
      published_at: '2024-12-15',
      reading_time: 8,
      slug: 'deep-learning-power',
    },
    {
      id: '2',
      title: 'The Future of Smart Grids in Bangladesh',
      excerpt: 'Exploring the potential and challenges of implementing smart grid technology...',
      featured_image: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&h=600&fit=crop',
      blog_categories: { name: 'Power Systems' },
      published_at: '2024-12-10',
      reading_time: 6,
      slug: 'smart-grids-bangladesh',
    },
    {
      id: '3',
      title: 'Getting Started with TensorFlow for Engineers',
      excerpt: 'A practical introduction to using TensorFlow for solving real-world engineering problems...',
      featured_image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&h=600&fit=crop',
      blog_categories: { name: 'Tutorial' },
      published_at: '2024-12-05',
      reading_time: 12,
      slug: 'tensorflow-tutorial',
    },
  ];

  const fallbackCourses = [
    {
      id: '1',
      title: 'Complete Power Systems Analysis',
      description: 'Master the fundamentals and advanced concepts of power systems...',
      featured_image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=600&fit=crop',
      students_count: 1250,
      duration_hours: 24,
      rating: 4.9,
      price: 4999,
      original_price: 7999,
      is_bestseller: true,
      slug: 'power-systems-analysis',
    },
    {
      id: '2',
      title: 'Machine Learning for Engineers',
      description: 'Learn practical ML techniques specifically designed for engineering applications...',
      featured_image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&h=600&fit=crop',
      students_count: 890,
      duration_hours: 18,
      rating: 4.8,
      price: 3999,
      original_price: 5999,
      is_bestseller: false,
      slug: 'ml-for-engineers',
    },
    {
      id: '3',
      title: 'Smart Grid Technologies',
      description: 'Comprehensive course on modern smart grid systems and IoT integration...',
      featured_image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=600&fit=crop',
      students_count: 560,
      duration_hours: 30,
      rating: 4.9,
      price: 5499,
      original_price: 8999,
      is_bestseller: true,
      slug: 'smart-grid-tech',
    },
  ];

  const fallbackResources = [
    {
      id: '1',
      title: 'Power Systems Analysis eBook',
      description: 'Comprehensive digital guide with 400+ pages covering advanced power systems...',
      featured_image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&h=600&fit=crop',
      reviews_count: 156,
      rating: 4.5,
      price: 999,
      original_price: 1499,
      slug: 'power-systems-ebook',
    },
    {
      id: '2',
      title: 'Engineering Templates Bundle',
      description: 'Professional templates for reports, presentations, and documentation...',
      featured_image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&h=600&fit=crop',
      reviews_count: 89,
      rating: 4.3,
      price: 599,
      original_price: 899,
      slug: 'engineering-templates',
    },
    {
      id: '3',
      title: 'ML Project Code Repository',
      description: 'Complete source code for 15+ machine learning projects with documentation...',
      featured_image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&h=600&fit=crop',
      reviews_count: 234,
      rating: 4.7,
      price: 1499,
      original_price: 2499,
      slug: 'ml-code-repo',
    },
  ];

  // Use database data or fallback
  const displayProjects = projects.length > 0 ? projects : fallbackProjects;
  const displayBlogPosts = blogPosts.length > 0 ? blogPosts : fallbackBlogPosts;
  const displayCourses = courses.length > 0 ? courses : fallbackCourses;
  const displayResources = resources.length > 0 ? resources : fallbackResources;

  // Staggered animation hooks
  const researchAnimation = useStaggeredAnimation(researchAreas.length, 150);
  const projectsAnimation = useStaggeredAnimation(displayProjects.length, 200);
  const blogAnimation = useStaggeredAnimation(displayBlogPosts.length, 150);
  const coursesAnimation = useStaggeredAnimation(displayCourses.length, 150);
  const resourcesAnimation = useStaggeredAnimation(displayResources.length, 150);

  return (
    <Layout>
      <SEOHead 
        title="Home"
        description="Raihan Raaz - AI/ML Researcher, Research Assistant at AIUB & BRACU, specializing in Electric Vehicle Research, Smart Grid, Power System Analysis, EV Load Forecasting. Explore courses, tutorials, research publications, and digital products."
        url="/"
        keywords={['Raihan Raaz', 'AI ML Researcher', 'Power Systems Engineer', 'AIUB', 'BRACU', 'Smart Grid', 'EV Research', 'Online Courses', 'Research Publications']}
      />
      
      {/* Hero Section */}
      <section className="relative min-h-[85vh] sm:min-h-[90vh] flex items-center overflow-hidden py-8 sm:py-0" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)' }}>
        {/* Neural Network / Circuit Pattern */}
        <div className="absolute inset-0">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            
            {/* Circuit/Neural lines */}
            <g stroke="#334155" strokeWidth="1" fill="none" opacity="0.4">
              <path d="M0,100 Q200,120 400,100 T800,110 T1200,95 T1600,105 T2000,100" />
              <path d="M0,200 Q150,180 300,200 T600,190 T900,210 T1200,195 T1500,205 T1800,200" />
              <path d="M0,350 Q250,370 500,350 T1000,360 T1500,345 T2000,355" />
              <path d="M0,500 Q300,480 600,500 T1200,490 T1800,505" />
              <path d="M0,650 Q200,670 400,650 T800,660 T1200,645 T1600,655" />
              <path d="M200,0 Q180,150 200,300 T190,600 T205,900" />
              <path d="M500,0 Q520,200 500,400 T510,800" />
              <path d="M800,0 Q780,250 800,500 T790,1000" />
              <path d="M1100,0 Q1120,180 1100,360 T1110,720" />
              <path d="M1400,0 Q1380,220 1400,440 T1390,880" />
            </g>
            
            {/* Diagonal neural connections */}
            <g stroke="#475569" strokeWidth="0.5" fill="none" opacity="0.3">
              <line x1="100" y1="50" x2="300" y2="200" />
              <line x1="300" y1="200" x2="500" y2="150" />
              <line x1="500" y1="150" x2="700" y2="300" />
              <line x1="700" y1="300" x2="900" y2="250" />
              <line x1="900" y1="250" x2="1100" y2="400" />
              <line x1="1100" y1="400" x2="1300" y2="350" />
              <line x1="1300" y1="350" x2="1500" y2="500" />
              <line x1="150" y1="400" x2="350" y2="300" />
              <line x1="350" y1="300" x2="550" y2="450" />
              <line x1="550" y1="450" x2="750" y2="350" />
              <line x1="750" y1="350" x2="950" y2="500" />
              <line x1="950" y1="500" x2="1150" y2="400" />
              <line x1="1150" y1="400" x2="1350" y2="550" />
              <line x1="200" y1="600" x2="400" y2="500" />
              <line x1="400" y1="500" x2="600" y2="650" />
              <line x1="600" y1="650" x2="800" y2="550" />
              <line x1="800" y1="550" x2="1000" y2="700" />
              <line x1="1000" y1="700" x2="1200" y2="600" />
            </g>
            
            {/* Neural nodes */}
            <g filter="url(#glow)">
              <circle cx="100" cy="100" r="3" fill="#64748b" />
              <circle cx="300" cy="200" r="4" fill="#f59e0b" opacity="0.8" />
              <circle cx="500" cy="150" r="3" fill="#64748b" />
              <circle cx="700" cy="300" r="4" fill="#f59e0b" opacity="0.6" />
              <circle cx="900" cy="250" r="3" fill="#64748b" />
              <circle cx="1100" cy="400" r="4" fill="#f59e0b" opacity="0.7" />
              <circle cx="1300" cy="350" r="3" fill="#64748b" />
              <circle cx="1500" cy="500" r="4" fill="#f59e0b" opacity="0.5" />
              <circle cx="150" cy="400" r="3" fill="#64748b" />
              <circle cx="350" cy="300" r="4" fill="#f59e0b" opacity="0.6" />
              <circle cx="550" cy="450" r="3" fill="#64748b" />
              <circle cx="750" cy="350" r="4" fill="#f59e0b" opacity="0.8" />
              <circle cx="950" cy="500" r="3" fill="#64748b" />
              <circle cx="1150" cy="400" r="4" fill="#f59e0b" opacity="0.5" />
              <circle cx="1350" cy="550" r="3" fill="#64748b" />
              <circle cx="200" cy="600" r="4" fill="#f59e0b" opacity="0.7" />
              <circle cx="400" cy="500" r="3" fill="#64748b" />
              <circle cx="600" cy="650" r="4" fill="#f59e0b" opacity="0.6" />
              <circle cx="800" cy="550" r="3" fill="#64748b" />
              <circle cx="1000" cy="700" r="4" fill="#f59e0b" opacity="0.8" />
              <circle cx="1200" cy="600" r="3" fill="#64748b" />
            </g>
            
            {/* Animated pulse circles */}
            <circle cx="300" cy="200" r="8" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.3">
              <animate attributeName="r" values="4;12;4" dur="3s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.5;0;0.5" dur="3s" repeatCount="indefinite" />
            </circle>
            <circle cx="750" cy="350" r="8" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.3">
              <animate attributeName="r" values="4;12;4" dur="3s" repeatCount="indefinite" begin="1s" />
              <animate attributeName="opacity" values="0.5;0;0.5" dur="3s" repeatCount="indefinite" begin="1s" />
            </circle>
            <circle cx="1000" cy="700" r="8" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.3">
              <animate attributeName="r" values="4;12;4" dur="3s" repeatCount="indefinite" begin="2s" />
              <animate attributeName="opacity" values="0.5;0;0.5" dur="3s" repeatCount="indefinite" begin="2s" />
            </circle>
          </svg>
        </div>
        
        <div className="container relative z-10 px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left Content */}
            <div className="text-center lg:text-left order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 mb-6 sm:mb-8 animate-fade-in" style={{ animationDelay: '0.1s', animationFillMode: 'both' }}>
                <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="text-xs sm:text-sm font-medium">Research Assistant, BRAC University</span>
              </div>
              
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 sm:mb-6 font-serif">
                <span className="text-white animate-fade-in" style={{ animationDelay: '0.3s', animationFillMode: 'both' }}>I am </span>
                <br />
                <RotatingTypingText />
              </h1>
              
              <p className="text-base sm:text-lg md:text-xl text-slate-300 mb-6 sm:mb-8 leading-relaxed max-w-xl mx-auto lg:mx-0 animate-fade-in" style={{ animationDelay: '2.5s', animationFillMode: 'both' }}>
                Research Assistant at <span className="text-amber-400 font-medium">BRAC University</span>, 
                specializing in <span className="text-amber-400 font-medium">Power Systems</span>,{' '}
                <span className="text-amber-400 font-medium">AI/Machine Learning</span>, and{' '}
                <span className="text-amber-400 font-medium">DIgSILENT PowerFactory</span>.{' '}
                M.Sc. & B.Sc. in EEE from AIUB.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start animate-fade-in" style={{ animationDelay: '2.8s', animationFillMode: 'both' }}>
                <Button asChild size="lg" className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold px-6 sm:px-8 rounded-full transition-transform hover:scale-105 text-sm sm:text-base">
                  <Link to="/projects">
                    Discover My Work
                    <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
                  </Link>
                </Button>
                <Button asChild size="lg" className="bg-transparent border-2 border-slate-500 text-slate-300 hover:bg-slate-800 hover:border-slate-400 px-6 sm:px-8 rounded-full transition-transform hover:scale-105 text-sm sm:text-base">
                  <Link to="/cv">
                    <Download className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                    Download CV
                  </Link>
                </Button>
              </div>
            </div>
            
            {/* Right - Profile Image */}
            <div className="relative flex justify-center order-1 lg:order-2 animate-fade-in" style={{ animationDelay: '0.5s', animationFillMode: 'both' }}>
              <div className="relative group">
                <div className="absolute inset-0 rounded-full border-2 border-amber-500/30 transition-transform duration-500 group-hover:scale-[1.15]" style={{ transform: 'scale(1.1)' }} />
                <div className="w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-80 lg:h-80 xl:w-96 xl:h-96 rounded-full border-4 border-amber-500/50 overflow-hidden bg-slate-800 transition-transform duration-500 group-hover:scale-105">
                  <img 
                    src={graduationPhoto} 
                    alt="Raihan Raaz"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-2 right-0 sm:right-4 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full bg-amber-500 text-slate-900 font-semibold text-xs sm:text-sm shadow-lg transition-transform hover:scale-110">
                  Ph.D. Aspirant
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Me Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-muted/30">
        <div className="container px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-start">
              <AnimatedSection animation="slide-right">
                <div className="w-12 h-1 bg-amber-500 mb-4 sm:mb-6" />
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold font-serif mb-4 sm:mb-6">
                  Bridging Research and{' '}
                  <span className="text-amber-500">Real-World Impact</span>
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base md:text-lg leading-relaxed mb-6 sm:mb-8 text-justify">
                  I am Raihan, a Research Assistant at BRAC University specializing in Power Systems, AI/ML, and data-driven optimization. With M.Sc. and B.Sc. degrees in EEE from AIUB (Summa Cum Laude, Gold Medal), my work bridges modern power system analysis, renewable energy integration, and intelligent algorithms. I have hands-on expertise in DIgSILENT PowerFactory, PSCAD, ETAP, MATLAB, and Python-based ML frameworks, and I am passionate about translating research into practical solutions for sustainable energy systems.
                </p>
                <Button asChild size="lg" className="rounded-full bg-slate-800 hover:bg-slate-700 text-white transition-transform hover:scale-105 text-sm sm:text-base">
                  <Link to="/about">
                    Learn More About Me
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </AnimatedSection>
              
              <div ref={researchAnimation.ref} className="grid grid-cols-2 gap-3 sm:gap-4">
                {researchAreas.map((area, index) => (
                  <div 
                    key={index} 
                    className={`p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-background border border-border hover:shadow-xl hover:border-amber-500/30 transition-all duration-500 hover:-translate-y-1 ${
                      researchAnimation.isVisible 
                        ? 'opacity-100 translate-y-0' 
                        : 'opacity-0 translate-y-8'
                    }`}
                    style={{ transitionDelay: `${researchAnimation.getItemDelay(index)}ms` }}
                  >
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-amber-500/10 flex items-center justify-center mb-3 sm:mb-4 transition-transform group-hover:scale-110">
                      <area.icon className="h-5 w-5 sm:h-6 sm:w-6 text-amber-500" />
                    </div>
                    <h4 className="font-bold text-sm sm:text-base mb-1 sm:mb-2">{area.title}</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground">{area.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="container px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <AnimatedSection className="text-center mb-8 sm:mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-4 sm:mb-6" />
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold font-serif mb-3 sm:mb-4">
                Featured <span className="text-amber-500">Projects</span>
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2">
                Explore my research projects and practical applications in power systems, AI/ML, and engineering innovation.
              </p>
            </AnimatedSection>
            
            <div ref={projectsAnimation.ref} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-10">
              {displayProjects.map((project: any, index: number) => (
                <div 
                  key={project.id} 
                  className={`bg-background rounded-xl sm:rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all duration-500 hover:-translate-y-2 group ${
                    projectsAnimation.isVisible 
                      ? 'opacity-100 translate-y-0' 
                      : 'opacity-0 translate-y-12'
                  }`}
                  style={{ transitionDelay: `${projectsAnimation.getItemDelay(index)}ms` }}
                >
                  <div className="relative h-36 sm:h-48 overflow-hidden">
                    <img 
                      src={project.featured_image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop'} 
                      alt={project.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                    {project.is_featured && (
                      <Badge className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-amber-500 text-slate-900 hover:bg-amber-500 text-xs">
                        Featured
                      </Badge>
                    )}
                  </div>
                  <div className="p-4 sm:p-6">
                    <h3 className="font-bold text-base sm:text-lg mb-2 group-hover:text-amber-500 transition-colors line-clamp-2">{project.title}</h3>
                    <p className="text-muted-foreground text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2">{project.description}</p>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3 sm:mb-4">
                      {(project.tags || []).slice(0, 3).map((tag: string, i: number) => (
                        <Badge key={i} variant="secondary" className="text-[10px] sm:text-xs">{tag}</Badge>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button asChild variant="outline" className="flex-1 rounded-full transition-all hover:bg-amber-500 hover:text-slate-900 hover:border-amber-500 text-xs sm:text-sm h-8 sm:h-10">
                        <Link to={`/projects/${project.slug}`}>
                          <ExternalLink className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                          View Project
                        </Link>
                      </Button>
                      {project.github_link && (
                        <Button variant="outline" size="icon" className="rounded-full transition-all hover:bg-amber-500 hover:text-slate-900 hover:border-amber-500 h-8 w-8 sm:h-10 sm:w-10" asChild>
                          <a href={project.github_link} target="_blank" rel="noopener noreferrer">
                            <Github className="h-3 w-3 sm:h-4 sm:w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <AnimatedSection className="text-center" delay={400}>
              <Button asChild variant="outline" size="lg" className="rounded-full transition-transform hover:scale-105 text-sm sm:text-base">
                <Link to="/projects">
                  View All Projects
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Latest Publications */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <AnimatedSection className="flex flex-wrap justify-between items-end gap-4 mb-12">
              <div>
                <h2 className="text-4xl md:text-5xl font-bold font-serif mb-2">
                  Latest <span className="text-amber-500">Publications</span>
                </h2>
                <p className="text-muted-foreground">
                  Peer-reviewed research contributions in top-tier journals and conferences.
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full transition-transform hover:scale-105">
                <Link to="/publications">
                  View All Publications
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </AnimatedSection>
            
            <div className="space-y-6">
              {publications.length > 0 ? publications.map((pub, index) => (
                <AnimatedSection key={pub.id} delay={index * 150}>
                  <div className="bg-background rounded-2xl p-6 border border-border hover:shadow-lg hover:border-amber-500/30 transition-all duration-300 hover:-translate-x-1">
                    <div className="flex gap-6">
                      <div className="text-4xl font-bold text-amber-500 font-serif">{String(index + 1).padStart(2, '0')}</div>
                      <div className="flex-1">
                        <Link to={`/publications/${pub.slug}`} className="block">
                          <h3 className="font-bold text-xl mb-2 hover:text-amber-500 transition-colors">{pub.title}</h3>
                        </Link>
                        <p className="text-muted-foreground mb-4">
                          {pub.journal_name || pub.conference_name} • {pub.year} • <span className="text-amber-500">📖 {pub.citation_count || 0} citations</span>
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {pub.doi && (
                            <Button variant="outline" size="sm" className="rounded-full transition-all hover:bg-amber-500 hover:text-slate-900 hover:border-amber-500">
                              <ExternalLink className="h-4 w-4 mr-2" />
                              DOI: {pub.doi}
                            </Button>
                          )}
                          {pub.pdf_url && (
                            <Button variant="ghost" size="sm" className="rounded-full" asChild>
                              <a href={pub.pdf_url} target="_blank" rel="noopener noreferrer">
                                <FileText className="h-4 w-4 mr-2" />
                                PDF
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </AnimatedSection>
              )) : (
                <p className="text-center text-muted-foreground py-8">No publications found.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* From the Blog */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <AnimatedSection className="text-center mb-12">
              <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
              <h2 className="text-4xl md:text-5xl font-bold font-serif mb-4">
                From the <span className="text-amber-500">Blog</span>
              </h2>
              <p className="text-muted-foreground text-lg">
                Insights, tutorials, and thoughts on engineering, AI, and education.
              </p>
            </AnimatedSection>
            
            <div ref={blogAnimation.ref} className="grid md:grid-cols-3 gap-6 mb-10">
              {displayBlogPosts.map((post: any, index: number) => (
                <div 
                  key={post.id} 
                  className={`bg-background rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all duration-500 hover:-translate-y-2 group ${
                    blogAnimation.isVisible 
                      ? 'opacity-100 translate-y-0' 
                      : 'opacity-0 translate-y-12'
                  }`}
                  style={{ transitionDelay: `${blogAnimation.getItemDelay(index)}ms` }}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={post.featured_image || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=600&fit=crop'} 
                      alt={post.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                    <Badge className="absolute top-4 left-4 bg-slate-800 text-white hover:bg-slate-800">
                      {post.blog_categories?.name || 'Article'}
                    </Badge>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {post.published_at ? new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Draft'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {post.reading_time || 5} min read
                      </span>
                    </div>
                    <h3 className="font-bold text-lg mb-2 group-hover:text-amber-500 transition-colors line-clamp-2">{post.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{post.excerpt}</p>
                    <Link to={`/blog/${post.slug}`} className="text-amber-500 font-medium flex items-center gap-1 hover:gap-2 transition-all">
                      Read More
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            
            <AnimatedSection className="text-center" delay={400}>
              <Button asChild size="lg" className="rounded-full bg-slate-800 hover:bg-slate-700 text-white transition-transform hover:scale-105">
                <Link to="/blog">
                  View All Posts
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="py-20 bg-muted/30">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <AnimatedSection className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold font-serif mb-4">
                Featured <span className="text-amber-500">Courses</span>
              </h2>
              <p className="text-muted-foreground text-lg">
                Learn from comprehensive courses designed to advance your engineering career.
              </p>
            </AnimatedSection>
            
            <div ref={coursesAnimation.ref} className="grid md:grid-cols-3 gap-6 mb-10">
              {displayCourses.map((course: any, index: number) => (
                <div 
                  key={course.id} 
                  className={`bg-background rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all duration-500 hover:-translate-y-2 group ${
                    coursesAnimation.isVisible 
                      ? 'opacity-100 translate-y-0' 
                      : 'opacity-0 translate-y-12'
                  }`}
                  style={{ transitionDelay: `${coursesAnimation.getItemDelay(index)}ms` }}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={course.featured_image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=600&fit=crop'} 
                      alt={course.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                    {course.is_bestseller && (
                      <Badge className="absolute top-4 left-4 bg-amber-500 text-slate-900 hover:bg-amber-500">
                        Bestseller
                      </Badge>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="font-bold text-lg mb-2 group-hover:text-amber-500 transition-colors">{course.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{course.description}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        {(course.students_count || 0).toLocaleString()} students
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {course.duration_hours || 0} hours
                      </span>
                      <span className="flex items-center gap-1 text-amber-500">
                        <Star className="h-4 w-4 fill-amber-500" />
                        {course.rating || 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-2xl font-bold">৳{Number(course.price || 0).toLocaleString()}</span>
                        {course.original_price && (
                          <span className="text-muted-foreground line-through ml-2">৳{Number(course.original_price).toLocaleString()}</span>
                        )}
                      </div>
                      <Button 
                        className="bg-amber-500 hover:bg-amber-600 text-slate-900 rounded-full transition-transform hover:scale-105"
                        onClick={() => addItem({
                          id: course.id,
                          type: 'course',
                          title: course.title,
                          price: Number(course.price),
                          originalPrice: course.original_price ? Number(course.original_price) : undefined,
                          image: course.featured_image,
                          slug: course.slug,
                        })}
                        disabled={isInCart(course.id)}
                      >
                        {isInCart(course.id) ? 'In Cart' : 'Enroll'}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <AnimatedSection className="text-center" delay={400}>
              <Button asChild size="lg" className="rounded-full bg-slate-800 hover:bg-slate-700 text-white transition-transform hover:scale-105">
                <Link to="/courses">
                  Browse All Courses
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Digital Resources */}
      <section className="py-20">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            <AnimatedSection className="flex flex-wrap justify-between items-end gap-4 mb-12">
              <div>
                <div className="w-12 h-1 bg-amber-500 mb-6" />
                <h2 className="text-4xl md:text-5xl font-bold font-serif mb-2">
                  Digital <span className="text-amber-500">Resources</span>
                </h2>
                <p className="text-muted-foreground">
                  eBooks, templates, and tools to accelerate your learning journey.
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full transition-transform hover:scale-105">
                <Link to="/products">
                  Visit Shop
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </AnimatedSection>
            
            <div ref={resourcesAnimation.ref} className="grid md:grid-cols-3 gap-6">
              {displayResources.map((resource: any, index: number) => (
                <div 
                  key={resource.id} 
                  className={`bg-background rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all duration-500 hover:-translate-y-2 group ${
                    resourcesAnimation.isVisible 
                      ? 'opacity-100 translate-y-0' 
                      : 'opacity-0 translate-y-12'
                  }`}
                  style={{ transitionDelay: `${resourcesAnimation.getItemDelay(index)}ms` }}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={resource.featured_image || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&h=600&fit=crop'} 
                      alt={resource.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                    <Badge className="absolute top-4 left-4 bg-slate-800 text-white hover:bg-slate-800">
                      {resource.resource_type || 'Digital'}
                    </Badge>
                  </div>
                  <div className="p-6">
                    <h3 className="font-bold text-lg mb-2 group-hover:text-amber-500 transition-colors">{resource.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{resource.description}</p>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mb-4">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < Math.floor(Number(resource.rating) || 0) ? 'fill-amber-500 text-amber-500' : 'text-muted'}`} />
                      ))}
                      <span className="ml-1">({resource.reviews_count || 0})</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-2xl font-bold">৳{Number(resource.price || 0).toLocaleString()}</span>
                        {resource.original_price && (
                          <span className="text-muted-foreground line-through ml-2">৳{Number(resource.original_price).toLocaleString()}</span>
                        )}
                      </div>
                      <Button 
                        className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full transition-transform hover:scale-105"
                        onClick={() => addItem({
                          id: resource.id,
                          type: 'product',
                          title: resource.title,
                          price: Number(resource.price),
                          originalPrice: resource.original_price ? Number(resource.original_price) : undefined,
                          image: resource.featured_image,
                          slug: resource.slug,
                        })}
                        disabled={isInCart(resource.id)}
                      >
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        {isInCart(resource.id) ? 'In Cart' : 'Add'}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stay Updated Newsletter */}
      <NewsletterSection />
    </Layout>
  );
}
