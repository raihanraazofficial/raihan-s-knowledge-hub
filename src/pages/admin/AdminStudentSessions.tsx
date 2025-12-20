import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';
import { Monitor, Smartphone, Tablet, Globe, Search, LogOut, RefreshCw, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface StudentSession {
  id: string;
  user_id: string;
  session_token: string;
  device_info: string | null;
  ip_address: string | null;
  is_active: boolean;
  created_at: string;
  last_active_at: string;
  location?: string | null;
  profile?: {
    full_name: string | null;
    email: string | null;
  } | null;
}

export default function AdminStudentSessions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [terminateSession, setTerminateSession] = useState<StudentSession | null>(null);

  const { data: sessions, isLoading, refetch } = useQuery({
    queryKey: ['admin-student-sessions'],
    queryFn: async () => {
      // Fetch sessions
      const { data: sessionsData, error } = await supabase
        .from('student_sessions')
        .select('*')
        .order('last_active_at', { ascending: false });
      if (error) throw error;

      // Fetch profiles for these users
      const userIds = [...new Set(sessionsData.map(s => s.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return sessionsData.map(session => ({
        ...session,
        profile: profileMap.get(session.user_id) || null,
      })) as StudentSession[];
    },
    refetchInterval: 30000,
  });

  const terminateMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('student_sessions')
        .update({ is_active: false })
        .eq('id', sessionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-student-sessions'] });
      toast({ title: 'Session terminated successfully' });
      setTerminateSession(null);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to terminate session', description: error.message, variant: 'destructive' });
    },
  });

  const terminateAllMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('student_sessions')
        .update({ is_active: false })
        .eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-student-sessions'] });
      toast({ title: 'All sessions terminated for user' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to terminate sessions', description: error.message, variant: 'destructive' });
    },
  });

  const getDeviceIcon = (deviceInfo: string | null) => {
    if (!deviceInfo) return <Monitor className="h-4 w-4" />;
    const lower = deviceInfo.toLowerCase();
    if (lower.includes('mobile') || lower.includes('android') || lower.includes('iphone')) {
      return <Smartphone className="h-4 w-4" />;
    }
    if (lower.includes('tablet') || lower.includes('ipad')) {
      return <Tablet className="h-4 w-4" />;
    }
    return <Monitor className="h-4 w-4" />;
  };

  const parseDeviceInfo = (deviceInfo: string | null) => {
    if (!deviceInfo) return { browser: 'Unknown', os: 'Unknown' };
    try {
      // Try parsing as JSON first
      const parsed = JSON.parse(deviceInfo);
      return {
        browser: parsed.browser || 'Unknown',
        os: parsed.os || parsed.platform || 'Unknown',
      };
    } catch {
      // If not JSON, return as-is
      return { browser: deviceInfo.substring(0, 50), os: '' };
    }
  };

  const filteredSessions = sessions?.filter((session) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      session.profile?.full_name?.toLowerCase().includes(search) ||
      session.profile?.email?.toLowerCase().includes(search) ||
      session.ip_address?.includes(search) ||
      session.device_info?.toLowerCase().includes(search)
    );
  });

  const activeSessions = filteredSessions?.filter((s) => s.is_active) || [];
  const inactiveSessions = filteredSessions?.filter((s) => !s.is_active) || [];

  // Group sessions by user
  const sessionsByUser = activeSessions.reduce((acc, session) => {
    if (!acc[session.user_id]) {
      acc[session.user_id] = [];
    }
    acc[session.user_id].push(session);
    return acc;
  }, {} as Record<string, StudentSession[]>);

  const usersWithMultipleSessions = Object.entries(sessionsByUser).filter(([_, sessions]) => sessions.length > 1);

  if (isLoading) {
    return (
      <div className="flex min-h-screen">
        <AdminSidebar />
        <main className="flex-1 p-8">
          <Skeleton className="h-8 w-48 mb-8" />
          <Skeleton className="h-[400px] w-full" />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Student Sessions</h1>
            <p className="text-muted-foreground">Monitor active student connections and devices</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-green-500/10">
                  <Users className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{activeSessions.length}</p>
                  <p className="text-sm text-muted-foreground">Active Sessions</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-amber-500/10">
                  <Monitor className="h-6 w-6 text-amber-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{usersWithMultipleSessions.length}</p>
                  <p className="text-sm text-muted-foreground">Multi-Device Users</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-muted">
                  <Globe className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{new Set(activeSessions.map(s => s.ip_address)).size}</p>
                  <p className="text-sm text-muted-foreground">Unique IPs</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-muted">
                  <LogOut className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{inactiveSessions.length}</p>
                  <p className="text-sm text-muted-foreground">Inactive Sessions</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, IP address, or device..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Active Sessions Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-green-500"></span>
              Active Sessions ({activeSessions.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeSessions.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No active sessions</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Device</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Sessions</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeSessions.map((session) => {
                    const deviceInfo = parseDeviceInfo(session.device_info);
                    const userSessions = sessionsByUser[session.user_id] || [];
                    return (
                      <TableRow key={session.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{session.profile?.full_name || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground">{session.profile?.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getDeviceIcon(session.device_info)}
                            <div>
                              <p className="text-sm">{deviceInfo.browser}</p>
                              <p className="text-xs text-muted-foreground">{deviceInfo.os}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono text-xs">
                            {session.ip_address || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {formatDistanceToNow(new Date(session.last_active_at), { addSuffix: true })}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={userSessions.length > 1 ? 'default' : 'secondary'}>
                            {userSessions.length} device(s)
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setTerminateSession(session)}
                              className="text-destructive hover:text-destructive"
                            >
                              <LogOut className="h-4 w-4 mr-1" />
                              End
                            </Button>
                            {userSessions.length > 1 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => terminateAllMutation.mutate(session.user_id)}
                                className="text-destructive hover:text-destructive"
                              >
                                End All
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Terminate Session Dialog */}
        <AlertDialog open={!!terminateSession} onOpenChange={() => setTerminateSession(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Terminate Session</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to terminate this session for {terminateSession?.profile?.full_name}?
              They will be logged out from this device.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => terminateSession && terminateMutation.mutate(terminateSession.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Terminate
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}
