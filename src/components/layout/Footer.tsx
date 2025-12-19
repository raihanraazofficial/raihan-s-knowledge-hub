import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Linkedin, Github, Twitter, Youtube, GraduationCap, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

export function Footer() {
  const [email, setEmail] = useState('');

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
                <span className="text-sm text-slate-400">Researcher & Educator</span>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Advancing knowledge in EEE, AI/ML, and Power Systems through research, education, and innovative solutions.
            </p>
            <div className="flex gap-3">
              <a href="#" className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors">
                <Linkedin className="h-4 w-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors">
                <Github className="h-4 w-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors">
                <Twitter className="h-4 w-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-slate-600 flex items-center justify-center text-slate-400 hover:text-amber-400 hover:border-amber-400 transition-colors">
                <Youtube className="h-4 w-4" />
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
              <Button className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-medium">
                <Send className="h-4 w-4 mr-2" />
                Subscribe
              </Button>
            </div>
          </div>
        </div>

        {/* Contact Bar */}
        <div className="mt-12 pt-8 border-t border-slate-700/50">
          <div className="flex flex-wrap justify-center lg:justify-between items-center gap-6 text-slate-400 text-sm">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <span>contact@raihanraaz.com</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              <span>+880 1234-567890</span>
            </div>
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
            <Link to="#" className="text-slate-500 hover:text-amber-400 transition-colors">Privacy Policy</Link>
            <Link to="#" className="text-slate-500 hover:text-amber-400 transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
