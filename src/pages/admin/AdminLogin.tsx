import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Loader2, AlertTriangle, Lock, KeyRound } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

const loginSchema = z.object({
  email: z.string().email('Invalid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface PendingAuthData {
  pendingToken: string;
  encryptedCredentials: {
    email: string;
    encrypted: string;
    key: string;
    iv: string;
  };
  expiresAt: string;
}

// Generate a device fingerprint based on browser info
const generateDeviceFingerprint = (): string => {
  const ua = navigator.userAgent;
  const screen = `${window.screen.width}x${window.screen.height}`;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const language = navigator.language;
  
  // Create a hash-like string from these values
  const raw = `${ua}|${screen}|${timezone}|${language}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `fp_${Math.abs(hash).toString(36)}`;
};

const STORAGE_KEY = 'admin_2fa_session';

export default function AdminLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [checkingSession, setCheckingSession] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const pendingAuthRef = useRef<PendingAuthData | null>(null);
  const deviceFingerprint = useRef<string>(generateDeviceFingerprint());

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const MAX_ATTEMPTS = 5;
  const LOCKOUT_DURATION = 5 * 60 * 1000;

  const checkIsAdmin = async (userId: string): Promise<boolean> => {
    const { data, error } = await supabase.rpc('has_role', {
      _user_id: userId,
      _role: 'admin'
    });
    if (error) return false;
    return data === true;
  };

  const check2FAStatus = async (userId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('user_2fa')
      .select('is_enabled')
      .eq('user_id', userId)
      .maybeSingle();
    
    if (error || !data) return false;
    return data.is_enabled === true;
  };

  // Check if there's a valid 2FA session (12-hour grace period)
  const check2FASession = async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.functions.invoke('verify-2fa-session', {
        body: { 
          action: 'check',
          userId, 
          deviceFingerprint: deviceFingerprint.current 
        }
      });
      
      if (error) {
        console.error('Error checking 2FA session:', error);
        return false;
      }
      
      return data?.valid === true;
    } catch (e) {
      console.error('2FA session check failed:', e);
      return false;
    }
  };

  // Create a new 2FA session after successful verification
  const create2FASession = async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.functions.invoke('verify-2fa-session', {
        body: { 
          action: 'create',
          userId, 
          deviceFingerprint: deviceFingerprint.current 
        }
      });
      
      if (error || !data?.success) {
        console.error('Error creating 2FA session:', error);
        return false;
      }
      
      // Store session token locally
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        userId,
        sessionToken: data.sessionToken,
        expiresAt: data.expiresAt,
        deviceFingerprint: deviceFingerprint.current
      }));
      
      return true;
    } catch (e) {
      console.error('2FA session creation failed:', e);
      return false;
    }
  };

  const createPendingAuth = async (userId: string, email: string, password: string): Promise<PendingAuthData | null> => {
    const { data, error } = await supabase.functions.invoke('create-pending-2fa-auth', {
      body: { userId, email, password }
    });
    
    if (error || !data?.success) {
      console.error('Failed to create pending auth:', error);
      return null;
    }
    
    return {
      pendingToken: data.pendingToken,
      encryptedCredentials: data.encryptedCredentials,
      expiresAt: data.expiresAt,
    };
  };

  const verify2FACode = async (userId: string, code: string, pendingToken?: string): Promise<{ valid: boolean; rateLimited?: boolean; error?: string }> => {
    const { data, error } = await supabase.functions.invoke('verify-2fa-login', {
      body: { userId, code, pendingToken }
    });
    
    if (error) {
      console.error('2FA verification error:', error);
      return { valid: false, error: error.message };
    }
    
    return {
      valid: data?.valid === true,
      rateLimited: data?.rateLimited,
      error: data?.error,
    };
  };

  const complete2FAAuth = async (): Promise<{ email: string; password: string } | null> => {
    if (!pendingAuthRef.current || !pendingUserId) return null;

    const { data, error } = await supabase.functions.invoke('complete-2fa-auth', {
      body: {
        pendingToken: pendingAuthRef.current.pendingToken,
        userId: pendingUserId,
        encryptedCredentials: pendingAuthRef.current.encryptedCredentials,
      }
    });

    if (error || !data?.success) {
      console.error('Failed to complete 2FA auth:', error);
      return null;
    }

    return { email: data.email, password: data.password };
  };

  const onSubmit = async (data: LoginFormData) => {
    if (isLocked) {
      setError('Too many failed attempts. Please try again later.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (authError) {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);

        if (newAttempts >= MAX_ATTEMPTS) {
          setIsLocked(true);
          setTimeout(() => {
            setIsLocked(false);
            setAttempts(0);
          }, LOCKOUT_DURATION);
          setError('Too many failed attempts. Account locked for 5 minutes.');
        } else {
          setError('Invalid credentials. Please try again.');
        }
        return;
      }

      if (!authData.user) {
        setError('Authentication failed. Please try again.');
        return;
      }

      // Verify admin role
      const isAdmin = await checkIsAdmin(authData.user.id);

      if (!isAdmin) {
        await supabase.auth.signOut();
        setError('Access denied. Admin privileges required.');
        return;
      }

      // Check if 2FA is enabled
      const has2FA = await check2FAStatus(authData.user.id);

      if (has2FA) {
        // Check if there's a valid 2FA session (12-hour grace period)
        setCheckingSession(true);
        const hasValidSession = await check2FASession(authData.user.id);
        setCheckingSession(false);
        
        if (hasValidSession) {
          // Skip 2FA - session is still valid
          setAttempts(0);
          toast({
            title: 'Welcome back, Admin',
            description: 'Logged in with remembered 2FA session.',
          });
          navigate('/admin');
          return;
        }

        // Sign out and require 2FA verification
        await supabase.auth.signOut();
        setPendingUserId(authData.user.id);
        
        const pendingAuth = await createPendingAuth(authData.user.id, data.email, data.password);
        
        if (!pendingAuth) {
          setError('Failed to initialize 2FA. Please try again.');
          return;
        }
        
        pendingAuthRef.current = pendingAuth;
        setRequires2FA(true);
        return;
      }

      // Success without 2FA
      setAttempts(0);
      toast({
        title: 'Welcome back, Admin',
        description: 'You have successfully logged in.',
      });
      navigate('/admin');
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2FA = async () => {
    if (!pendingUserId || totpCode.length !== 6) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await verify2FACode(
        pendingUserId, 
        totpCode, 
        pendingAuthRef.current?.pendingToken
      );

      if (result.rateLimited) {
        setIsLocked(true);
        setRequires2FA(false);
        setPendingUserId(null);
        pendingAuthRef.current = null;
        setError(result.error || 'Too many failed attempts. Please try again later.');
        setTotpCode('');
        return;
      }

      if (!result.valid) {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        
        if (newAttempts >= MAX_ATTEMPTS) {
          setIsLocked(true);
          setRequires2FA(false);
          setPendingUserId(null);
          pendingAuthRef.current = null;
          setTimeout(() => {
            setIsLocked(false);
            setAttempts(0);
          }, LOCKOUT_DURATION);
          setError('Too many failed attempts. Account locked for 5 minutes.');
        } else {
          setError(result.error || 'Invalid verification code. Please try again.');
        }
        setTotpCode('');
        return;
      }

      // Complete 2FA auth and get credentials
      const credentials = await complete2FAAuth();
      
      if (!credentials) {
        setError('Session expired. Please login again.');
        setRequires2FA(false);
        setPendingUserId(null);
        pendingAuthRef.current = null;
        return;
      }

      // Re-authenticate the user
      const { error: reAuthError } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      // Clear sensitive data immediately
      pendingAuthRef.current = null;

      if (reAuthError) {
        setError('Session expired. Please login again.');
        setRequires2FA(false);
        setPendingUserId(null);
        return;
      }

      // Create 2FA session for 12-hour grace period
      await create2FASession(pendingUserId);

      // Success
      setAttempts(0);
      toast({
        title: 'Welcome back, Admin',
        description: '2FA verified. You won\'t need to verify again for 12 hours on this device.',
      });
      navigate('/admin');
    } catch (err) {
      setError('Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setRequires2FA(false);
    setPendingUserId(null);
    setTotpCode('');
    setError(null);
    pendingAuthRef.current = null;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            {requires2FA ? (
              <KeyRound className="h-6 w-6 text-primary" />
            ) : (
              <Shield className="h-6 w-6 text-primary" />
            )}
          </div>
          <CardTitle className="text-2xl">
            {requires2FA ? 'Two-Factor Authentication' : 'Admin Portal'}
          </CardTitle>
          <CardDescription>
            {requires2FA 
              ? 'Enter the 6-digit code from your authenticator app'
              : 'Secure access for authorized administrators only'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLocked && (
            <Alert variant="destructive" className="mb-4">
              <Lock className="h-4 w-4" />
              <AlertDescription>
                Account temporarily locked due to multiple failed attempts. 
                Please wait 5 minutes before trying again.
              </AlertDescription>
            </Alert>
          )}

          {error && !isLocked && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {requires2FA ? (
            <div className="space-y-6">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={totpCode}
                  onChange={setTotpCode}
                  disabled={isLoading || isLocked}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="space-y-2">
                <Button 
                  className="w-full" 
                  onClick={handleVerify2FA}
                  disabled={isLoading || isLocked || totpCode.length !== 6}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Verify Code'
                  )}
                </Button>
                <Button 
                  variant="ghost" 
                  className="w-full"
                  onClick={handleBack}
                  disabled={isLoading}
                >
                  Back to Login
                </Button>
              </div>

              <p className="text-xs text-center text-muted-foreground">
                After verification, you won't need to enter 2FA for 12 hours on this device
              </p>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="admin@example.com"
                          autoComplete="email"
                          disabled={isLoading || isLocked}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          autoComplete="current-password"
                          disabled={isLoading || isLocked}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isLoading || isLocked}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {checkingSession ? 'Checking session...' : 'Authenticating...'}
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Sign In
                    </>
                  )}
                </Button>
              </form>
            </Form>
          )}

          {attempts > 0 && attempts < MAX_ATTEMPTS && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {MAX_ATTEMPTS - attempts} attempts remaining
            </p>
          )}

          <div className="mt-6 rounded-lg bg-muted/50 p-4">
            <p className="text-xs text-muted-foreground text-center">
              <Shield className="inline h-3 w-3 mr-1" />
              This is a restricted area. All login attempts are monitored and logged 
              for security purposes.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
