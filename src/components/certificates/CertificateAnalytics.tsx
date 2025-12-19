import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Award, Download, TrendingUp, Calendar } from 'lucide-react';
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

  const { data: recentCertificates } = useQuery({
    queryKey: ['recent-certificates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificates')
        .select(`
          id,
          certificate_number,
          student_name,
          course_title,
          issued_at,
          download_count
        `)
        .order('issued_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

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

      {/* Recent Certificates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Certificates</CardTitle>
        </CardHeader>
        <CardContent>
          {recentCertificates && recentCertificates.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Certificate ID</th>
                    <th className="text-left py-2 font-medium">Student</th>
                    <th className="text-left py-2 font-medium">Course</th>
                    <th className="text-left py-2 font-medium">Issued</th>
                    <th className="text-right py-2 font-medium">Downloads</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCertificates.map((cert) => (
                    <tr key={cert.id} className="border-b last:border-0">
                      <td className="py-2">
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                          {cert.certificate_number}
                        </code>
                      </td>
                      <td className="py-2">{cert.student_name || 'Unknown'}</td>
                      <td className="py-2">{cert.course_title || 'Unknown'}</td>
                      <td className="py-2 text-muted-foreground">
                        {new Date(cert.issued_at).toLocaleDateString()}
                      </td>
                      <td className="py-2 text-right">
                        <Badge variant="secondary">{cert.download_count || 0}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No certificates have been issued yet.</p>
              <p className="text-sm mt-1">Certificates are generated when students complete courses with all quizzes passed.</p>
            </div>
          )}
        </CardContent>
      </Card>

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
