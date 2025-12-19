import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Award, Download, TrendingUp, Calendar, Ban, Eye, Search } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface CertificateAnalytics {
  course_id: string;
  course_title: string;
  total_certificates: number;
  total_downloads: number;
  last_issued_at: string | null;
  certificates_last_30_days: number;
  certificates_last_7_days: number;
}

export function CertificateAnalytics() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [selectedCert, setSelectedCert] = useState<any>(null);
  const [revokeReason, setRevokeReason] = useState('');

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['certificate-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificate_analytics')
        .select('*')
        .order('total_certificates', { ascending: false });
      if (error) throw error;
      return data as CertificateAnalytics[];
    },
  });

  const { data: allCertificates } = useQuery({
    queryKey: ['all-certificates', searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('certificates')
        .select(`
          id,
          certificate_number,
          student_name,
          course_title,
          issued_at,
          download_count,
          is_revoked,
          revoked_at,
          revoke_reason,
          user_id,
          course_id
        `)
        .order('issued_at', { ascending: false });
      
      if (searchTerm) {
        query = query.or(`certificate_number.ilike.%${searchTerm}%,student_name.ilike.%${searchTerm}%,course_title.ilike.%${searchTerm}%`);
      }
      
      const { data, error } = await query.limit(50);
      if (error) throw error;
      return data;
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from('certificates')
        .update({
          is_revoked: true,
          revoked_at: new Date().toISOString(),
          revoke_reason: reason,
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-certificates'] });
      queryClient.invalidateQueries({ queryKey: ['certificate-analytics'] });
      toast({ title: 'Certificate revoked successfully' });
      setRevokeDialogOpen(false);
      setSelectedCert(null);
      setRevokeReason('');
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleRevoke = (cert: any) => {
    setSelectedCert(cert);
    setRevokeDialogOpen(true);
  };

  const confirmRevoke = () => {
    if (!revokeReason.trim()) {
      toast({ title: 'Please provide a reason for revocation', variant: 'destructive' });
      return;
    }
    revokeMutation.mutate({ id: selectedCert.id, reason: revokeReason });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const totalCertificates = analytics?.reduce((sum, a) => sum + Number(a.total_certificates), 0) || 0;
  const totalDownloads = analytics?.reduce((sum, a) => sum + Number(a.total_downloads || 0), 0) || 0;
  const last7Days = analytics?.reduce((sum, a) => sum + Number(a.certificates_last_7_days), 0) || 0;
  const last30Days = analytics?.reduce((sum, a) => sum + Number(a.certificates_last_30_days), 0) || 0;

  const chartData = analytics?.filter(a => Number(a.total_certificates) > 0).map(a => ({
    name: a.course_title?.substring(0, 20) + (a.course_title?.length > 20 ? '...' : ''),
    certificates: Number(a.total_certificates),
    downloads: Number(a.total_downloads || 0),
  })) || [];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Certificates</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCertificates}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Downloads</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDownloads}</div>
            <p className="text-xs text-muted-foreground">PDF downloads</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Last 7 Days</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{last7Days}</div>
            <p className="text-xs text-muted-foreground">New certificates</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Last 30 Days</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{last30Days}</div>
            <p className="text-xs text-muted-foreground">New certificates</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Certificates by Course</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" className="text-xs" />
                  <YAxis dataKey="name" type="category" width={150} className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))', 
                      border: '1px solid hsl(var(--border))' 
                    }}
                  />
                  <Bar dataKey="certificates" fill="hsl(var(--primary))" name="Certificates" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="downloads" fill="hsl(var(--muted-foreground))" name="Downloads" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Certificate Management Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Certificate Management</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search certificates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {allCertificates && allCertificates.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Certificate ID</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allCertificates.map((cert) => (
                  <TableRow key={cert.id}>
                    <TableCell>
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                        {cert.certificate_number}
                      </code>
                    </TableCell>
                    <TableCell>{cert.student_name || 'Unknown'}</TableCell>
                    <TableCell>{cert.course_title || 'Unknown'}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(cert.issued_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {cert.is_revoked ? (
                        <div>
                          <Badge variant="destructive">Revoked</Badge>
                          {cert.revoke_reason && (
                            <p className="text-xs text-muted-foreground mt-1 max-w-[150px] truncate" title={cert.revoke_reason}>
                              {cert.revoke_reason}
                            </p>
                          )}
                        </div>
                      ) : (
                        <Badge className="bg-green-500">Valid</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                        >
                          <a href={`/certificate/${cert.certificate_number}`} target="_blank" rel="noopener noreferrer">
                            <Eye className="h-4 w-4" />
                          </a>
                        </Button>
                        {!cert.is_revoked && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRevoke(cert)}
                          >
                            <Ban className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No certificates found.</p>
              <p className="text-sm mt-1">Certificates are generated when students complete courses.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revoke Dialog */}
      <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Certificate</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              You are about to revoke certificate <strong>{selectedCert?.certificate_number}</strong> for <strong>{selectedCert?.student_name}</strong>.
            </p>
            <p className="text-sm text-destructive">
              This action cannot be undone. The certificate will be marked as invalid.
            </p>
            <div className="space-y-2">
              <Label>Reason for Revocation *</Label>
              <Textarea
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="e.g., Terms violation, fraud detection, etc."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmRevoke} disabled={revokeMutation.isPending}>
              Revoke Certificate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Per-Course Analytics */}
      {analytics && analytics.filter(a => Number(a.total_certificates) > 0).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Analytics by Course</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.filter(a => Number(a.total_certificates) > 0).map((course) => (
                <div key={course.course_id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{course.course_title}</p>
                    <p className="text-sm text-muted-foreground">
                      Last issued: {course.last_issued_at 
                        ? new Date(course.last_issued_at).toLocaleDateString() 
                        : 'Never'}
                    </p>
                  </div>
                  <div className="flex gap-4 text-right">
                    <div>
                      <p className="text-lg font-bold">{Number(course.total_certificates)}</p>
                      <p className="text-xs text-muted-foreground">Certificates</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold">{Number(course.total_downloads || 0)}</p>
                      <p className="text-xs text-muted-foreground">Downloads</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
