import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

// Generate a unique session token
const generateSessionToken = () => {
  return crypto.randomUUID() + '-' + Date.now().toString(36);
};

// Get or create session token from localStorage
const getSessionToken = () => {
  let token = localStorage.getItem('student_session_token');
  if (!token) {
    token = generateSessionToken();
    localStorage.setItem('student_session_token', token);
  }
  return token;
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isSessionValid: boolean;
  signUp: (email: string, password: string, fullName: string, avatarUrl?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; sessionConflict?: boolean }>;
  signOut: () => Promise<void>;
  checkSessionValidity: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSessionValid, setIsSessionValid] = useState(true);

  // Parse device info from user agent
  const parseDeviceInfo = useCallback((userAgent: string) => {
    let device = 'Desktop';
    if (/mobile/i.test(userAgent)) device = 'Mobile';
    else if (/tablet/i.test(userAgent)) device = 'Tablet';
    
    let browser = 'Browser';
    if (/chrome/i.test(userAgent) && !/edge/i.test(userAgent)) browser = 'Chrome';
    else if (/firefox/i.test(userAgent)) browser = 'Firefox';
    else if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) browser = 'Safari';
    else if (/edge/i.test(userAgent)) browser = 'Edge';
    else if (/opera/i.test(userAgent)) browser = 'Opera';
    
    return { device, browser };
  }, []);

  // Log login attempt and trigger alert for new devices
  const logLoginAttempt = useCallback(async (userId: string, status: 'success' | 'failed', failureReason?: string) => {
    try {
      const userAgent = navigator.userAgent;
      const { device, browser } = parseDeviceInfo(userAgent);
      
      await supabase.from('login_logs').insert({
        user_id: userId,
        user_agent: userAgent,
        device_type: device,
        browser: browser,
        login_status: status,
        failure_reason: failureReason || null,
      });

      // Trigger login alert for successful logins
      if (status === 'success') {
        supabase.functions.invoke('login-alert', {
          body: {
            userId,
            deviceType: device,
            browser: browser,
            loginTime: new Date().toISOString(),
          },
        }).catch(err => console.error('Login alert failed:', err));
      }
    } catch (error) {
      console.error('Failed to log login attempt:', error);
    }
  }, [parseDeviceInfo]);

  // Check if user is a student
  const checkIfStudent = useCallback(async (userId: string): Promise<boolean> => {
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'student')
      .maybeSingle();
    return !!data;
  }, []);

  // Check session validity for students (allow up to 5 devices)
  const checkSessionValidity = useCallback(async (): Promise<boolean> => {
    if (!user) return true;

    const isStudent = await checkIfStudent(user.id);
    if (!isStudent) {
      setIsSessionValid(true);
      return true;
    }

    const sessionToken = getSessionToken();
    const { data } = await supabase
      .from('student_sessions')
      .select('session_token, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('last_active_at', { ascending: false })
      .limit(5);

    // Check if current session is among the 2 most recent active sessions
    const isValidSession = data?.some(s => s.session_token === sessionToken);
    
    if (data && data.length > 0 && !isValidSession) {
      setIsSessionValid(false);
      return false;
    }

    setIsSessionValid(true);
    return true;
  }, [user, checkIfStudent]);

  // Register session for students (allow up to 5 devices)
  const registerStudentSession = useCallback(async (userId: string) => {
    const isStudent = await checkIfStudent(userId);
    if (!isStudent) return;

    const sessionToken = getSessionToken();
    
    // Check if this session already exists
    const { data: existingSession } = await supabase
      .from('student_sessions')
      .select('id')
      .eq('user_id', userId)
      .eq('session_token', sessionToken)
      .maybeSingle();

    if (existingSession) {
      // Update existing session
      await supabase
        .from('student_sessions')
        .update({ is_active: true, last_active_at: new Date().toISOString() })
        .eq('id', existingSession.id);
    } else {
      // Get all active sessions for user
      const { data: activeSessions } = await supabase
        .from('student_sessions')
        .select('id, last_active_at')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('last_active_at', { ascending: true });

      // If already 5 sessions, deactivate the oldest one
      if (activeSessions && activeSessions.length >= 5) {
        await supabase
          .from('student_sessions')
          .update({ is_active: false })
          .eq('id', activeSessions[0].id);
      }

      // Insert new session
      await supabase
        .from('student_sessions')
        .insert({
          user_id: userId,
          session_token: sessionToken,
          device_info: navigator.userAgent,
          is_active: true,
          last_active_at: new Date().toISOString()
        });
    }
  }, [checkIfStudent]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Register session when user logs in
        if (event === 'SIGNED_IN' && session?.user) {
          setTimeout(() => {
            registerStudentSession(session.user.id);
          }, 0);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [registerStudentSession]);

  // Periodically check session validity for students
  useEffect(() => {
    if (!user) return;

    const checkInterval = setInterval(() => {
      checkSessionValidity();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(checkInterval);
  }, [user, checkSessionValidity]);

  const signUp = async (email: string, password: string, fullName: string, avatarUrl?: string) => {
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName, avatar_url: avatarUrl }
      }
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    // Generate new session token for this login
    const newToken = generateSessionToken();
    localStorage.setItem('student_session_token', newToken);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error) {
      // We can't log failed attempts without user_id easily, 
      // but successful logins will be logged
      return { error };
    }
    
    // Log successful login
    if (data.user) {
      setTimeout(() => {
        logLoginAttempt(data.user.id, 'success');
      }, 0);
    }
    
    setIsSessionValid(true);
    return { error };
  };

  const signOut = async () => {
    // Clean up student session
    if (user) {
      await supabase
        .from('student_sessions')
        .delete()
        .eq('user_id', user.id);
    }
    
    localStorage.removeItem('student_session_token');
    const { error } = await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setIsSessionValid(true);
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isSessionValid, signUp, signIn, signOut, checkSessionValidity }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}