import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Linkedin, Github, Facebook, GraduationCap, Send, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export function Footer() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubscribe = async () => {
    if (!email.trim()) {
      toast({ title: 'Please enter your email', variant: 'destructive' });
      return;
    }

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
          toast({ title: 'Already subscribed!', description: 'You are already on our mailing list.' });
        } else {
          throw new Error(data.error || 'Failed to subscribe');
        }
        return;
      }

      toast({ title: 'Subscribed!', description: 'Thank you for subscribing to our newsletter.' });
      setEmail('');
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to subscribe', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <footer style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)' }}>
      <div className="container py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <GraduationCap className="h-6 w-6 text-amber-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-white font-serif">Raihan Raaz</span>
                <span className="text-sm text-slate-400">Research Assistant, BRAC University</span>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Advancing knowledge in EEE, AI/ML, and Power Systems through research, education, and innovative solutions.
            </p>
            <div className="flex gap-3">
              <a 
                href="https://www.linkedin.com/in/raihanraazofficial/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a 
                href="https://github.com/raihanraazofficial" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <Github className="h-4 w-4" />
              </a>
              <a 
                href="https://www.facebook.com/raihanraaz.official" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a 
                href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <GraduationCap className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-bold text-white font-serif text-lg">Quick Links</h4>
            <nav className="flex flex-col gap-3">
              <Link to="/" className="text-slate-400 hover:text-amber-400 transition-colors">Home</Link>
              <Link to="/about" className="text-slate-400 hover:text-amber-400 transition-colors">About</Link>
              <Link to="/projects" className="text-slate-400 hover:text-amber-400 transition-colors">Projects</Link>
              <Link to="/publications" className="text-slate-400 hover:text-amber-400 transition-colors">Publications</Link>
            </nav>
          </div>

          {/* Resources */}
          <div className="space-y-4">
            <h4 className="font-bold text-white font-serif text-lg">Resources</h4>
            <nav className="flex flex-col gap-3">
              <Link to="/blog" className="text-slate-400 hover:text-amber-400 transition-colors">Blog</Link>
              <Link to="/cv" className="text-slate-400 hover:text-amber-400 transition-colors">CV Download</Link>
              <Link to="/courses" className="text-slate-400 hover:text-amber-400 transition-colors">Courses</Link>
              <a 
                href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-amber-400 transition-colors"
              >
                Google Scholar
              </a>
            </nav>
          </div>

          {/* Stay Updated */}
          <div className="space-y-4">
            <h4 className="font-bold text-white font-serif text-lg">Stay Updated</h4>
            <p className="text-sm text-slate-400">
              Subscribe to receive updates on new research, courses, and insights.
            </p>
            <div className="space-y-3">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-slate-800/50 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <Button 
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-medium"
                onClick={handleSubscribe}
                disabled={isLoading}
              >
                <Send className="h-4 w-4 mr-2" />
                {isLoading ? 'Subscribing...' : 'Subscribe'}
              </Button>
            </div>
            {/* WhatsApp Button */}
            <a 
              href="https://wa.me/8801970736970" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30 hover:border-green-500/50 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="font-medium">WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Contact Bar */}
        <div className="mt-12 pt-8 border-t border-slate-700/50">
          <div className="flex flex-wrap justify-center lg:justify-between items-center gap-6 text-slate-400 text-sm">
            <a href="mailto:raihanraaz.official@gmail.com" className="flex items-center gap-2 hover:text-amber-400 transition-colors">
              <Mail className="h-4 w-4" />
              <span>raihanraaz.official@gmail.com</span>
            </a>
            <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-green-400 transition-colors">
              <Phone className="h-4 w-4" />
              <span>+880 1970-736970</span>
            </a>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>Dhaka, Bangladesh</span>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 pt-6 border-t border-slate-700/50 flex flex-wrap justify-center md:justify-between items-center gap-4">
          <p className="text-slate-500 text-sm">© {new Date().getFullYear()} Raihan Raaz. All rights reserved.</p>
          <div className="flex gap-6 text-sm">
            <Link to="/privacy-policy" className="text-slate-500 hover:text-amber-400 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-slate-500 hover:text-amber-400 transition-colors">Terms of Service</Link>
            <Link to="/cookie-policy" className="text-slate-500 hover:text-amber-400 transition-colors">Cookie Policy</Link>
            <Link to="/refund-policy" className="text-slate-500 hover:text-amber-400 transition-colors">Refund Policy</Link>
          </div>
        </div>

        {/* Powered by Jarvis */}
        <div className="mt-4 text-center">
          <p className="text-slate-600 text-xs">
            Powered by <span className="text-amber-400 font-medium">Jarvis</span> • Made by <span className="text-amber-400 font-medium">RR</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
