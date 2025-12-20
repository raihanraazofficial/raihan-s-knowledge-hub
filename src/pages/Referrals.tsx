import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Navigate, Link } from 'react-router-dom';
import { 
  Users, 
  Gift, 
  Copy, 
  Share2, 
  Loader2, 
  CheckCircle,
  Clock,
  Trophy,
  Facebook,
  Twitter,
  MessageCircle
} from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function Referrals() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Fetch user's referrals
  const { data: referrals = [], isLoading } = useQuery({
    queryKey: ['my-referrals', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch user points
  const { data: userPoints } = useQuery({
    queryKey: ['user-points', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('user_points')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  if (authLoading) {
    return (
      <Layout>
        <div className="container py-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const generateReferralCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'REF-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const createNewReferral = async () => {
    setGenerating(true);
    try {
      const code = generateReferralCode();
      const { error } = await supabase
        .from('referrals')
        .insert({
          referrer_id: user.id,
          referral_code: code,
          reward_points: 50,
        });
      
      if (error) throw error;
      
      toast({ title: 'Referral code created!', description: `Your code: ${code}` });
      queryClient.invalidateQueries({ queryKey: ['my-referrals'] });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  const copyReferralLink = (code: string) => {
    const link = `${window.location.origin}/auth?ref=${code}`;
    navigator.clipboard.writeText(link);
    toast({ title: 'Copied!', description: 'Referral link copied to clipboard' });
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: 'Copied!', description: 'Referral code copied' });
  };

  const getReferralLink = (code: string) => {
    return `${window.location.origin}/auth?ref=${code}`;
  };

  const shareOnFacebook = (code: string) => {
    const url = getReferralLink(code);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
  };

  const shareOnTwitter = (code: string) => {
    const url = getReferralLink(code);
    const text = `Join using my referral link and we both earn rewards! 🎉`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
  };

  const shareOnWhatsApp = (code: string) => {
    const url = getReferralLink(code);
    const text = `Hey! Use my referral code *${code}* to sign up and we both earn rewards! 🎉\n\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const activeReferral = referrals.find(r => r.status === 'pending');
  const completedReferrals = referrals.filter(r => r.status === 'completed');
  const totalEarned = completedReferrals.reduce((sum, r) => sum + (r.reward_points || 0), 0);

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container max-w-4xl">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-3xl font-bold">Referral Program</h1>
              <Button variant="outline" asChild>
                <Link to="/customer-dashboard">← Back to My Purchases</Link>
              </Button>
            </div>
            <p className="text-muted-foreground">Invite friends and earn rewards when they make a purchase!</p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-3 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{referrals.length}</p>
                    <p className="text-sm text-muted-foreground">Total Referrals</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-emerald-500/10">
                    <CheckCircle className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedReferrals.length}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-amber-500/10">
                    <Trophy className="h-6 w-6 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{totalEarned}</p>
                    <p className="text-sm text-muted-foreground">Points Earned</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Current Referral Code or Create New */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5" />
                Your Referral Code
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeReferral ? (
                <div className="space-y-4">
                  <div className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg border border-primary/20 text-center">
                    <p className="text-3xl font-mono font-bold tracking-wider">{activeReferral.referral_code}</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Share this code with friends - earn {activeReferral.reward_points} points when they purchase!
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 justify-center">
                    <Button variant="outline" onClick={() => copyCode(activeReferral.referral_code)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy Code
                    </Button>
                    <Button variant="outline" onClick={() => copyReferralLink(activeReferral.referral_code)}>
                      <Share2 className="h-4 w-4 mr-2" />
                      Copy Link
                    </Button>
                    <Button 
                      className="bg-[#25d366] hover:bg-[#25d366]/90"
                      onClick={() => shareOnWhatsApp(activeReferral.referral_code)}
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      WhatsApp
                    </Button>
                    <Button 
                      className="bg-[#1877f2] hover:bg-[#1877f2]/90"
                      onClick={() => shareOnFacebook(activeReferral.referral_code)}
                    >
                      <Facebook className="h-4 w-4 mr-2" />
                      Facebook
                    </Button>
                    <Button 
                      className="bg-[#1da1f2] hover:bg-[#1da1f2]/90"
                      onClick={() => shareOnTwitter(activeReferral.referral_code)}
                    >
                      <Twitter className="h-4 w-4 mr-2" />
                      Twitter
                    </Button>
                  </div>

                  {activeReferral.expires_at && (
                    <p className="text-sm text-muted-foreground text-center">
                      <Clock className="inline h-3 w-3 mr-1" />
                      Expires: {format(new Date(activeReferral.expires_at), 'MMM d, yyyy')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Gift className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No active referral code</h3>
                  <p className="text-muted-foreground mb-4">
                    Generate a referral code to start inviting friends
                  </p>
                  <Button onClick={createNewReferral} disabled={generating}>
                    {generating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Generate Referral Code
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* How it works */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <span className="text-xl font-bold text-primary">1</span>
                  </div>
                  <h4 className="font-semibold mb-1">Share Your Code</h4>
                  <p className="text-sm text-muted-foreground">
                    Share your unique referral code with friends via social media or direct link
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <span className="text-xl font-bold text-primary">2</span>
                  </div>
                  <h4 className="font-semibold mb-1">Friend Signs Up</h4>
                  <p className="text-sm text-muted-foreground">
                    Your friend signs up using your referral link or enters your code
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <span className="text-xl font-bold text-primary">3</span>
                  </div>
                  <h4 className="font-semibold mb-1">Both Earn Rewards</h4>
                  <p className="text-sm text-muted-foreground">
                    When they make a purchase, you both earn bonus points!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Referral History */}
          {referrals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Referral History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {referrals.map((referral) => (
                    <div 
                      key={referral.id} 
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div>
                        <p className="font-mono font-medium">{referral.referral_code}</p>
                        <p className="text-sm text-muted-foreground">
                          Created: {format(new Date(referral.created_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={
                          referral.status === 'completed' ? 'default' : 
                          referral.status === 'pending' ? 'secondary' : 'outline'
                        }>
                          {referral.status}
                        </Badge>
                        {referral.status === 'completed' && (
                          <p className="text-sm text-emerald-500 mt-1">
                            +{referral.reward_points} points
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </Layout>
  );
}