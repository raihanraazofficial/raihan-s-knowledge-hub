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
      <div className="container py-10 sm:py-12 md:py-16 px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          {/* Brand */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6 text-amber-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg sm:text-xl font-bold text-white font-serif">Raihan Raaz</span>
                <span className="text-xs sm:text-sm text-slate-400">Research Assistant, BRAC University</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Advancing knowledge in EEE, AI/ML, and Power Systems through research, education, and innovative solutions.
            </p>
            <div className="flex gap-2 sm:gap-3">
              <a 
                href="https://www.linkedin.com/in/raihanraazofficial/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <Linkedin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
              <a 
                href="https://github.com/raihanraazofficial" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <Github className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
              <a 
                href="https://www.facebook.com/raihanraaz.official" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <Facebook className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
              <a 
                href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors"
              >
                <GraduationCap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3 sm:space-y-4">
            <h4 className="font-bold text-white font-serif text-base sm:text-lg">Quick Links</h4>
            <nav className="flex flex-col gap-2 sm:gap-3">
              <Link to="/" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">Home</Link>
              <Link to="/about" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">About</Link>
              <Link to="/projects" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">Projects</Link>
              <Link to="/publications" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">Publications</Link>
            </nav>
          </div>

          {/* Resources */}
          <div className="space-y-3 sm:space-y-4">
            <h4 className="font-bold text-white font-serif text-base sm:text-lg">Resources</h4>
            <nav className="flex flex-col gap-2 sm:gap-3">
              <Link to="/blog" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">Blog</Link>
              <Link to="/cv" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">CV Download</Link>
              <Link to="/courses" className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base">Courses</Link>
              <a 
                href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-amber-400 transition-colors text-sm sm:text-base"
              >
                Google Scholar
              </a>
            </nav>
          </div>

          {/* Stay Updated */}
          <div className="space-y-3 sm:space-y-4 sm:col-span-2 lg:col-span-1">
            <h4 className="font-bold text-white font-serif text-base sm:text-lg">Stay Updated</h4>
            <p className="text-xs sm:text-sm text-slate-400">
              Subscribe to receive updates on new research, courses, and insights.
            </p>
            <div className="space-y-2 sm:space-y-3">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg bg-slate-800/50 border border-slate-700 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500 text-sm sm:text-base"
              />
              <Button 
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-medium text-sm sm:text-base"
                onClick={handleSubscribe}
                disabled={isLoading}
              >
                <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2" />
                {isLoading ? 'Subscribing...' : 'Subscribe'}
              </Button>
            </div>
            {/* WhatsApp Button */}
            <a 
              href="https://wa.me/8801970736970" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30 hover:border-green-500/50 transition-colors text-sm sm:text-base"
            >
              <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="font-medium">WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Contact Bar */}
        <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-slate-700/50">
          <div className="flex flex-col sm:flex-row flex-wrap justify-center lg:justify-between items-center gap-4 sm:gap-6 text-slate-400 text-xs sm:text-sm">
            <a href="mailto:raihanraaz.official@gmail.com" className="flex items-center gap-2 hover:text-amber-400 transition-colors">
              <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="break-all">raihanraaz.official@gmail.com</span>
            </a>
            <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-green-400 transition-colors">
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>+880 1970-736970</span>
            </a>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Dhaka, Bangladesh</span>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-700/50 flex flex-col sm:flex-row flex-wrap justify-center md:justify-between items-center gap-3 sm:gap-4">
          <p className="text-slate-500 text-xs sm:text-sm text-center">© {new Date().getFullYear()} Raihan Raaz. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-3 sm:gap-6 text-xs sm:text-sm">
            <Link to="/privacy-policy" className="text-slate-500 hover:text-amber-400 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-slate-500 hover:text-amber-400 transition-colors">Terms</Link>
            <Link to="/cookie-policy" className="text-slate-500 hover:text-amber-400 transition-colors">Cookies</Link>
            <Link to="/refund-policy" className="text-slate-500 hover:text-amber-400 transition-colors">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
