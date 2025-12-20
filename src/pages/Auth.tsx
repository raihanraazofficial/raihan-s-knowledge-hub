import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { Loader2, ArrowLeft, Mail, Lock, User, Shield, KeyRound } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signUpSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export default function Auth() {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('signin');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaQuestion, setCaptchaQuestion] = useState({ a: 0, b: 0, answer: 0 });

  // Rate limiting state
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState<Date | null>(null);

  // Sign In form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  // Sign Up form state
  const [fullName, setFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');

  const generateCaptcha = useCallback(() => {
    const a = Math.floor(Math.random() * 10) + 1;
    const b = Math.floor(Math.random() * 10) + 1;
    setCaptchaQuestion({ a, b, answer: a + b });
    setCaptchaAnswer('');
  }, []);

  useEffect(() => {
    generateCaptcha();
    // Check for existing lockout
    const storedLockout = localStorage.getItem('login_lockout');
    const storedAttempts = localStorage.getItem('login_attempts');
    if (storedLockout) {
      const lockoutDate = new Date(storedLockout);
      if (lockoutDate > new Date()) {
        setIsLocked(true);
        setLockoutTime(lockoutDate);
      } else {
        localStorage.removeItem('login_lockout');
        localStorage.removeItem('login_attempts');
      }
    }
    if (storedAttempts) {
      setLoginAttempts(parseInt(storedAttempts));
    }
  }, [generateCaptcha]);

  // Countdown for lockout
  useEffect(() => {
    if (!isLocked || !lockoutTime) return;
    const interval = setInterval(() => {
      if (lockoutTime <= new Date()) {
        setIsLocked(false);
        setLockoutTime(null);
        setLoginAttempts(0);
        localStorage.removeItem('login_lockout');
        localStorage.removeItem('login_attempts');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isLocked, lockoutTime]);

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const verifyCaptcha = () => {
    if (parseInt(captchaAnswer) === captchaQuestion.answer) {
      return true;
    }
    toast({
      title: 'Captcha Failed',
      description: 'Please solve the math problem correctly.',
      variant: 'destructive',
    });
    generateCaptcha();
    return false;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if locked out
    if (isLocked) {
      toast({
        title: 'Too Many Attempts',
        description: 'Please wait before trying again.',
        variant: 'destructive',
      });
      return;
    }
    
    if (!verifyCaptcha()) return;
    setLoading(true);

    try {
      const result = signInSchema.safeParse({ email: signInEmail, password: signInPassword });
      if (!result.success) {
        toast({
          title: 'Validation Error',
          description: result.error.errors[0].message,
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      const { error } = await signIn(signInEmail, signInPassword);
      if (error) {
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);
        localStorage.setItem('login_attempts', newAttempts.toString());
        
        // Lock after 5 failed attempts
        if (newAttempts >= 5) {
          const lockout = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes lockout
          setIsLocked(true);
          setLockoutTime(lockout);
          localStorage.setItem('login_lockout', lockout.toISOString());
          toast({
            title: 'Account Temporarily Locked',
            description: 'Too many failed attempts. Please wait 5 minutes.',
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Sign In Failed',
            description: `${error.message} (${5 - newAttempts} attempts remaining)`,
            variant: 'destructive',
          });
        }
        generateCaptcha();
      } else {
        // Reset on successful login
        setLoginAttempts(0);
        localStorage.removeItem('login_attempts');
        localStorage.removeItem('login_lockout');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCaptcha()) return;
    setLoading(true);

    try {
      const result = signUpSchema.safeParse({
        fullName,
        email: signUpEmail,
        password: signUpPassword,
        confirmPassword,
        avatarUrl,
      });

      if (!result.success) {
        toast({
          title: 'Validation Error',
          description: result.error.errors[0].message,
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      const { error } = await signUp(signUpEmail, signUpPassword, fullName, avatarUrl);
      if (error) {
        const message = error.message.includes('already registered')
          ? 'An account with this email already exists.'
          : error.message;
        toast({
          title: 'Sign Up Failed',
          description: message,
          variant: 'destructive',
        });
        generateCaptcha();
      } else {
        toast({
          title: 'Account Created',
          description: 'Please check your email for verification link.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      toast({
        title: 'Error',
        description: 'Please enter your email address.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Email Sent',
          description: 'Check your email for password reset instructions.',
        });
        setShowForgotPassword(false);
        setResetEmail('');
      }
    } finally {
      setLoading(false);
    }
  };

  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)' }}>
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="authNetwork" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                <circle cx="50" cy="50" r="1.5" fill="#94a3b8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#authNetwork)" />
          </svg>
        </div>

        <div className="container relative z-10 px-4">
          <div className="max-w-md mx-auto">
            <Button variant="ghost" size="sm" onClick={() => setShowForgotPassword(false)} className="text-slate-300 hover:text-white hover:bg-white/10 mb-6">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Sign In
            </Button>

            <Card className="border-slate-700 bg-slate-900/80 backdrop-blur-sm">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-4">
                  <KeyRound className="h-6 w-6 text-amber-400" />
                </div>
                <CardTitle className="text-2xl font-serif text-white">Reset Password</CardTitle>
                <CardDescription className="text-slate-400">Enter your email to receive reset instructions</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reset-email" className="text-slate-300">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <Input
                        id="reset-email"
                        type="email"
                        placeholder="your@email.com"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                        required
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Reset Link
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)' }}>
      <div className="absolute inset-0 opacity-20">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="authNetwork2" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
              <circle cx="50" cy="50" r="1.5" fill="#94a3b8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#authNetwork2)" />
        </svg>
      </div>

      <div className="container relative z-10 px-4">
        <div className="max-w-md mx-auto">
          <Button asChild variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-white/10 mb-6">
            <Link to="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>

          <Card className="border-slate-700 bg-slate-900/80 backdrop-blur-sm">
            <CardHeader className="text-center pb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-6 w-6 text-amber-400" />
              </div>
              <CardTitle className="text-2xl font-serif text-white">Welcome</CardTitle>
              <CardDescription className="text-slate-400">Sign in or create your account</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-slate-800 mb-6">
                  <TabsTrigger value="signin" className="data-[state=active]:bg-amber-500 data-[state=active]:text-slate-900">Sign In</TabsTrigger>
                  <TabsTrigger value="signup" className="data-[state=active]:bg-amber-500 data-[state=active]:text-slate-900">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="signin">
                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signin-email" className="text-slate-300">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                          id="signin-email"
                          type="email"
                          placeholder="your@email.com"
                          value={signInEmail}
                          onChange={(e) => setSignInEmail(e.target.value)}
                          className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signin-password" className="text-slate-300">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                          id="signin-password"
                          type="password"
                          placeholder="••••••••"
                          value={signInPassword}
                          onChange={(e) => setSignInPassword(e.target.value)}
                          className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2 p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                      <Label className="text-slate-300 text-sm flex items-center gap-2">
                        <Shield className="h-4 w-4 text-amber-400" />
                        Security Check
                      </Label>
                      <div className="flex items-center gap-3">
                        <span className="text-white font-medium">
                          {captchaQuestion.a} + {captchaQuestion.b} = ?
                        </span>
                        <Input
                          type="number"
                          value={captchaAnswer}
                          onChange={(e) => setCaptchaAnswer(e.target.value)}
                          className="w-20 bg-slate-800 border-slate-700 text-white text-center focus:border-amber-500"
                          placeholder="?"
                          required
                        />
                        <Button type="button" variant="ghost" size="sm" onClick={generateCaptcha} className="text-slate-400 hover:text-white">
                          Refresh
                        </Button>
                      </div>
                    </div>

                    <Button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Sign In
                    </Button>

                    <Button type="button" variant="link" onClick={() => setShowForgotPassword(true)} className="w-full text-amber-400 hover:text-amber-300">
                      Forgot your password?
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullname" className="text-slate-300">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                          id="fullname"
                          type="text"
                          placeholder="Your Name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="text-slate-300">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="your@email.com"
                          value={signUpEmail}
                          onChange={(e) => setSignUpEmail(e.target.value)}
                          className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="avatar-url" className="text-slate-300">Profile Picture URL (optional)</Label>
                      <Input
                        id="avatar-url"
                        type="url"
                        placeholder="https://example.com/your-photo.jpg"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-slate-300">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                          id="signup-password"
                          type="password"
                          placeholder="••••••••"
                          value={signUpPassword}
                          onChange={(e) => setSignUpPassword(e.target.value)}
                          className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm-password" className="text-slate-300">Confirm Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                          id="confirm-password"
                          type="password"
                          placeholder="••••••••"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="pl-10 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2 p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                      <Label className="text-slate-300 text-sm flex items-center gap-2">
                        <Shield className="h-4 w-4 text-amber-400" />
                        Security Check
                      </Label>
                      <div className="flex items-center gap-3">
                        <span className="text-white font-medium">
                          {captchaQuestion.a} + {captchaQuestion.b} = ?
                        </span>
                        <Input
                          type="number"
                          value={captchaAnswer}
                          onChange={(e) => setCaptchaAnswer(e.target.value)}
                          className="w-20 bg-slate-800 border-slate-700 text-white text-center focus:border-amber-500"
                          placeholder="?"
                          required
                        />
                        <Button type="button" variant="ghost" size="sm" onClick={generateCaptcha} className="text-slate-400 hover:text-white">
                          Refresh
                        </Button>
                      </div>
                    </div>

                    <Button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Create Account
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}