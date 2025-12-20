import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Navigate } from 'react-router-dom';
import { User, Save, Award, CheckCircle, Smartphone, Monitor, LogOut, Shield, Loader2, History, Globe, Clock, Phone } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { TwoFactorSetup } from '@/components/settings/TwoFactorSetup';
import { AddressManager } from '@/components/profile/AddressManager';

export default function ProfileSettings() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  // Get current session token
  const currentSessionToken = localStorage.getItem('student_session_token');

  // Check if user is a student
  const { data: isStudent } = useQuery({
    queryKey: ['user-is-student', user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'student')
        .maybeSingle();
      return !!data;
    },
    enabled: !!user,
  });

  // Get student session
  const { data: studentSession, refetch: refetchSession } = useQuery({
    queryKey: ['student-session', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('student_sessions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!isStudent,
  });

  // Get login history
  const { data: loginLogs, isLoading: logsLoading } = useQuery({
    queryKey: ['login-logs', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('login_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const [form, setForm] = useState({
    full_name: '',
    avatar_url: '',
    bio: '',
    phone: '',
  });

  // Update form when profile loads
  useState(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        avatar_url: profile.avatar_url || '',
        bio: profile.bio || '',
        phone: (profile as any).phone || '',
      });
    }
  });

  // Use effect to update form when profile changes
  const formInitialized = profile && form.full_name === '' && form.avatar_url === '' && form.bio === '';
  if (formInitialized) {
    setForm({
      full_name: profile.full_name || '',
      avatar_url: profile.avatar_url || '',
      bio: profile.bio || '',
      phone: (profile as any).phone || '',
    });
  }

  const updateMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: data.full_name,
          avatar_url: data.avatar_url,
          bio: data.bio,
          phone: data.phone,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      toast({
        title: 'Profile Updated',
        description: 'Your profile has been saved successfully.',
      });

      // Trigger profile_complete badge check
      if (form.full_name && form.avatar_url && form.bio) {
        try {
          const response = await supabase.functions.invoke('award-badge', {
            body: {
              action_type: 'profile_updated',
              reference_id: user?.id,
            },
          });
          if (response.data?.newBadges?.length > 0) {
            // Badge notifications are handled by useAchievements hook toast
          }
        } catch (error) {
          console.error('Error checking profile badge:', error);
        }
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating profile',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(form);
  };

  // Parse device info from user agent
  const parseDeviceInfo = (userAgent: string | null) => {
    if (!userAgent) return { device: 'Unknown Device', browser: 'Unknown Browser' };
    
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
  };

  // Sign out from all devices
  const handleSignOutAllDevices = async () => {
    if (!user) return;
    setSigningOut(true);
    
    try {
      // Delete all student sessions
      await supabase
        .from('student_sessions')
        .delete()
        .eq('user_id', user.id);

      // Sign out current user
      await supabase.auth.signOut();
      localStorage.removeItem('student_session_token');
      
      toast({
        title: 'Signed Out',
        description: 'You have been signed out from all devices.',
      });
      
      window.location.href = '/auth';
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSigningOut(false);
    }
  };

  const isProfileComplete = form.full_name && form.avatar_url && form.bio;
  const isCurrentSession = studentSession?.session_token === currentSessionToken;

  if (authLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-48 mb-8" />
          <Skeleton className="h-96" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container max-w-2xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Profile Settings</h1>
            <p className="text-muted-foreground">
              Update your profile information to earn the Profile Pro badge
            </p>
          </div>

          {/* Profile Completion Status */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${isProfileComplete ? 'bg-emerald-500/10' : 'bg-muted'}`}>
                  {isProfileComplete ? (
                    <CheckCircle className="h-6 w-6 text-emerald-500" />
                  ) : (
                    <User className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">
                    {isProfileComplete ? 'Profile Complete!' : 'Complete Your Profile'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {isProfileComplete
                      ? 'You are eligible for the Profile Pro badge'
                      : 'Fill in your name, avatar URL, and bio to earn the Profile Pro badge'}
                  </p>
                </div>
                {isProfileComplete && (
                  <div className="flex items-center gap-2 text-emerald-500">
                    <Award className="h-5 w-5" />
                    <span className="text-sm font-medium">+20 pts</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Your Profile
              </CardTitle>
              <CardDescription>
                This information will be displayed publicly on the leaderboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              {profileLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Avatar Preview */}
                  <div className="flex items-center gap-6">
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={form.avatar_url || undefined} />
                      <AvatarFallback className="text-2xl">
                        {form.full_name?.charAt(0)?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <Label htmlFor="avatar_url">Avatar URL</Label>
                      <Input
                        id="avatar_url"
                        value={form.avatar_url}
                        onChange={e => setForm({ ...form, avatar_url: e.target.value })}
                        placeholder="https://example.com/your-photo.jpg"
                        className="mt-1"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Paste a URL to your profile picture
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={form.full_name}
                      onChange={e => setForm({ ...form, full_name: e.target.value })}
                      placeholder="Enter your full name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                      placeholder="01XXXXXXXXX"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your phone number for order notifications
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={form.bio}
                      onChange={e => setForm({ ...form, bio: e.target.value })}
                      placeholder="Tell us about yourself..."
                      rows={4}
                    />
                    <p className="text-xs text-muted-foreground">
                      A short bio about yourself (optional but needed for Profile Pro badge)
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <Button type="submit" disabled={updateMutation.isPending}>
                      <Save className="h-4 w-4 mr-2" />
                      {updateMutation.isPending ? 'Saving...' : 'Save Profile'}
                    </Button>
                    <p className="text-sm text-muted-foreground">
                      Email: {profile?.email || user.email}
                    </p>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Session Management - Only for Students */}
          {isStudent && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Active Sessions
                </CardTitle>
                <CardDescription>
                  As a student, you can only be logged in on one device at a time
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {studentSession ? (
                  <>
                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                      <div className="p-2 rounded-full bg-primary/10">
                        {parseDeviceInfo(studentSession.device_info).device === 'Mobile' ? (
                          <Smartphone className="h-5 w-5 text-primary" />
                        ) : (
                          <Monitor className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium">
                            {parseDeviceInfo(studentSession.device_info).device} - {parseDeviceInfo(studentSession.device_info).browser}
                          </p>
                          {isCurrentSession && (
                            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600">
                              Current Session
                            </Badge>
                          )}
                          {studentSession.is_active && (
                            <Badge variant="outline" className="border-emerald-500 text-emerald-600">
                              Active
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 truncate">
                          {studentSession.device_info?.substring(0, 60)}...
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Last active: {formatDistanceToNow(new Date(studentSession.last_active_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button 
                        variant="destructive" 
                        onClick={handleSignOutAllDevices}
                        disabled={signingOut}
                        className="flex-1"
                      >
                        {signingOut ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <LogOut className="h-4 w-4 mr-2" />
                        )}
                        Sign Out From All Devices
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      If you log in from a new device, your current session will be automatically terminated.
                    </p>
                  </>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <Shield className="h-10 w-10 mx-auto mb-3 opacity-50" />
                    <p>No active session found</p>
                    <p className="text-sm">Your session will be tracked when you log in again</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Login History */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Login History
              </CardTitle>
              <CardDescription>
                Recent login activity on your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : loginLogs && loginLogs.length > 0 ? (
                <div className="space-y-3">
                  {loginLogs.map((log, index) => (
                    <div 
                      key={log.id} 
                      className={`flex items-start gap-4 p-3 rounded-lg border ${
                        log.login_status === 'success' ? 'bg-muted/30' : 'bg-destructive/10 border-destructive/30'
                      }`}
                    >
                      <div className={`p-2 rounded-full ${
                        log.login_status === 'success' ? 'bg-emerald-500/10' : 'bg-destructive/10'
                      }`}>
                        {log.device_type === 'Mobile' ? (
                          <Smartphone className={`h-4 w-4 ${log.login_status === 'success' ? 'text-emerald-600' : 'text-destructive'}`} />
                        ) : (
                          <Monitor className={`h-4 w-4 ${log.login_status === 'success' ? 'text-emerald-600' : 'text-destructive'}`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm">
                            {log.device_type || 'Unknown'} - {log.browser || 'Unknown Browser'}
                          </p>
                          <Badge 
                            variant={log.login_status === 'success' ? 'outline' : 'destructive'}
                            className={log.login_status === 'success' ? 'border-emerald-500 text-emerald-600' : ''}
                          >
                            {log.login_status === 'success' ? 'Success' : 'Failed'}
                          </Badge>
                          {index === 0 && log.login_status === 'success' && (
                            <Badge variant="secondary">Current</Badge>
                          )}
                        </div>
                        {log.ip_address && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <Globe className="h-3 w-3" />
                            IP: {log.ip_address}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(log.created_at), 'MMM d, yyyy h:mm a')} 
                          ({formatDistanceToNow(new Date(log.created_at), { addSuffix: true })})
                        </p>
                        {log.failure_reason && (
                          <p className="text-xs text-destructive mt-1">
                            Reason: {log.failure_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <History className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p>No login history yet</p>
                  <p className="text-sm">Your login activity will appear here</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Two-Factor Authentication */}
          <div className="mt-6">
            <TwoFactorSetup />
          </div>

          {/* Address Manager */}
          <div className="mt-6">
            <AddressManager />
          </div>
        </div>
      </section>
    </Layout>
  );
}
