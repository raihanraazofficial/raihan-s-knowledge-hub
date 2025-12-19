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
import { useToast } from '@/hooks/use-toast';
import { Navigate } from 'react-router-dom';
import { User, Save, Award, CheckCircle } from 'lucide-react';

export default function ProfileSettings() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
  });

  // Update form when profile loads
  useState(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        avatar_url: profile.avatar_url || '',
        bio: profile.bio || '',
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

  const isProfileComplete = form.full_name && form.avatar_url && form.bio;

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
        </div>
      </section>
    </Layout>
  );
}
