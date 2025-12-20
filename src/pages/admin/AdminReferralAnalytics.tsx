import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line 
} from 'recharts';
import { Users, Gift, TrendingUp, Award, ArrowUpRight, CheckCircle, Clock, XCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminReferralAnalytics() {
  // Fetch referrals data
  const { data: referrals = [], isLoading: referralsLoading } = useQuery({
    queryKey: ['admin-referrals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch user profiles for names
  const { data: profiles = [] } = useQuery({
    queryKey: ['referrer-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email');
      if (error) throw error;
      return data;
    },
  });

  // Calculate stats
  const totalReferrals = referrals.length;
  const completedReferrals = referrals.filter((r: any) => r.status === 'completed').length;
  const pendingReferrals = referrals.filter((r: any) => r.status === 'pending').length;
  const totalRewardPoints = referrals.filter((r: any) => r.reward_claimed).reduce((sum: number, r: any) => sum + r.reward_points, 0);
  const conversionRate = totalReferrals > 0 ? ((completedReferrals / totalReferrals) * 100).toFixed(1) : 0;

  // Group by referrer for top referrers
  const referrerStats = referrals.reduce((acc: any, ref: any) => {
    if (!acc[ref.referrer_id]) {
      acc[ref.referrer_id] = { 
        referrer_id: ref.referrer_id, 
        total: 0, 
        completed: 0, 
        points: 0 
      };
    }
    acc[ref.referrer_id].total += 1;
    if (ref.status === 'completed') acc[ref.referrer_id].completed += 1;
    if (ref.reward_claimed) acc[ref.referrer_id].points += ref.reward_points;
    return acc;
  }, {});

  const topReferrers = Object.values(referrerStats)
    .sort((a: any, b: any) => b.completed - a.completed)
    .slice(0, 10)
    .map((r: any) => {
      const profile = profiles.find((p: any) => p.id === r.referrer_id);
      return {
        ...r,
        name: profile?.full_name || profile?.email || 'Unknown User',
      };
    });

  // Status distribution for pie chart
  const statusDistribution = [
    { name: 'Completed', value: completedReferrals, color: '#10B981' },
    { name: 'Pending', value: pendingReferrals, color: '#F59E0B' },
    { name: 'Expired', value: referrals.filter((r: any) => r.status === 'expired').length, color: '#EF4444' },
  ].filter(s => s.value > 0);

  // Referrals over time (last 30 days)
  const last30Days = [...Array(30)].map((_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (29 - i));
    return format(date, 'yyyy-MM-dd');
  });

  const referralsTrend = last30Days.map(date => ({
    date: format(new Date(date), 'MMM dd'),
    count: referrals.filter((r: any) => format(new Date(r.created_at), 'yyyy-MM-dd') === date).length,
    completed: referrals.filter((r: any) => 
      r.status === 'completed' && r.completed_at && format(new Date(r.completed_at), 'yyyy-MM-dd') === date
    ).length,
  }));

  if (referralsLoading) {
    return (
      <SidebarProvider>
        <AdminSidebar />
        <SidebarInset>
          <div className="p-6 space-y-6">
            <Skeleton className="h-10 w-64" />
            <div className="grid md:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <div className="p-6 space-y-6 bg-background min-h-screen">
          <div>
            <h1 className="text-3xl font-bold">Referral Analytics</h1>
            <p className="text-muted-foreground">Track referral program performance and top referrers</p>
          </div>

          {/* Stats Cards */}
          <div className="grid md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalReferrals}</div>
                <p className="text-xs text-muted-foreground">All time referrals</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-500">{completedReferrals}</div>
                <p className="text-xs text-muted-foreground">Successful conversions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-500">{conversionRate}%</div>
                <p className="text-xs text-muted-foreground">Referral success rate</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Points Awarded</CardTitle>
                <Gift className="h-4 w-4 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-500">{totalRewardPoints}</div>
                <p className="text-xs text-muted-foreground">Total reward points</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Referrals Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Referrals Over Time (Last 30 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={referralsTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" name="Created" stroke="#F59E0B" strokeWidth={2} />
                      <Line type="monotone" dataKey="completed" name="Completed" stroke="#10B981" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={100}
                        dataKey="value"
                      >
                        {statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Referrers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                Top Referrers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rank</TableHead>
                    <TableHead>Referrer</TableHead>
                    <TableHead className="text-center">Total Referrals</TableHead>
                    <TableHead className="text-center">Completed</TableHead>
                    <TableHead className="text-center">Conversion Rate</TableHead>
                    <TableHead className="text-right">Points Earned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topReferrers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                        No referrals yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    topReferrers.map((referrer: any, index: number) => (
                      <TableRow key={referrer.referrer_id}>
                        <TableCell>
                          <Badge variant={index < 3 ? 'default' : 'secondary'}>
                            #{index + 1}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{referrer.name}</TableCell>
                        <TableCell className="text-center">{referrer.total}</TableCell>
                        <TableCell className="text-center text-emerald-500">{referrer.completed}</TableCell>
                        <TableCell className="text-center">
                          {referrer.total > 0 ? ((referrer.completed / referrer.total) * 100).toFixed(0) : 0}%
                        </TableCell>
                        <TableCell className="text-right font-semibold text-purple-500">
                          {referrer.points}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Recent Referrals */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Referrals</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Referral Code</TableHead>
                    <TableHead>Referrer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead className="text-right">Reward</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referrals.slice(0, 20).map((referral: any) => {
                    const referrer = profiles.find((p: any) => p.id === referral.referrer_id);
                    return (
                      <TableRow key={referral.id}>
                        <TableCell className="font-mono">{referral.referral_code}</TableCell>
                        <TableCell>{referrer?.full_name || referrer?.email || 'Unknown'}</TableCell>
                        <TableCell>
                          <Badge variant={
                            referral.status === 'completed' ? 'default' :
                            referral.status === 'pending' ? 'secondary' : 'destructive'
                          }>
                            {referral.status === 'completed' && <CheckCircle className="h-3 w-3 mr-1" />}
                            {referral.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                            {referral.status === 'expired' && <XCircle className="h-3 w-3 mr-1" />}
                            {referral.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(referral.created_at), 'MMM dd, yyyy')}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {referral.completed_at ? format(new Date(referral.completed_at), 'MMM dd, yyyy') : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {referral.reward_claimed ? (
                            <span className="text-emerald-500">{referral.reward_points} pts</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}