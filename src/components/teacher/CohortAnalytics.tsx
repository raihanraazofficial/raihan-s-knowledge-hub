import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { Users, TrendingUp, Award, Clock } from 'lucide-react';

interface CohortAnalyticsProps {
  courseIds: string[];
}

export function CohortAnalytics({ courseIds }: CohortAnalyticsProps) {
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [timePeriod, setTimePeriod] = useState<'3m' | '6m' | '12m'>('6m');

  const months = timePeriod === '3m' ? 3 : timePeriod === '6m' ? 6 : 12;

  // Fetch courses
  const { data: courses } = useQuery({
    queryKey: ['cohort-courses', courseIds],
    queryFn: async () => {
      if (courseIds.length === 0) return [];
      const { data, error } = await supabase
        .from('courses')
        .select('id, title')
        .in('id', courseIds);
      if (error) throw error;
      return data;
    },
    enabled: courseIds.length > 0,
  });

  // Fetch enrollment data for cohort analysis
  const { data: enrollmentData, isLoading } = useQuery({
    queryKey: ['cohort-enrollments', courseIds, selectedCourse, months],
    queryFn: async () => {
      const startDate = startOfMonth(subMonths(new Date(), months));
      
      let query = supabase
        .from('enrollments')
        .select('*, courses(title)')
        .gte('enrolled_at', startDate.toISOString())
        .in('course_id', courseIds);
      
      if (selectedCourse !== 'all') {
        query = query.eq('course_id', selectedCourse);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: courseIds.length > 0,
  });

  // Process cohort data by month
  const cohortData = (() => {
    if (!enrollmentData) return [];
    
    const monthlyData: Record<string, {
      month: string;
      enrolled: number;
      active: number;
      completed: number;
      avgProgress: number;
      progressSum: number;
    }> = {};
    
    for (let i = months - 1; i >= 0; i--) {
      const date = subMonths(new Date(), i);
      const key = format(date, 'MMM yyyy');
      monthlyData[key] = { month: key, enrolled: 0, active: 0, completed: 0, avgProgress: 0, progressSum: 0 };
    }
    
    enrollmentData.forEach(enrollment => {
      if (!enrollment.enrolled_at) return;
      const enrollDate = parseISO(enrollment.enrolled_at);
      const key = format(enrollDate, 'MMM yyyy');
      
      if (monthlyData[key]) {
        monthlyData[key].enrolled++;
        if (enrollment.status === 'active') monthlyData[key].active++;
        if (enrollment.status === 'completed') monthlyData[key].completed++;
        monthlyData[key].progressSum += enrollment.progress_percent || 0;
      }
    });
    
    // Calculate averages
    Object.values(monthlyData).forEach(data => {
      data.avgProgress = data.enrolled > 0 ? Math.round(data.progressSum / data.enrolled) : 0;
    });
    
    return Object.values(monthlyData);
  })();

  // Calculate retention rates (students who stayed active)
  const retentionData = (() => {
    if (!enrollmentData) return [];
    
    const cohorts: Record<string, { total: number; retained: number }> = {};
    
    enrollmentData.forEach(enrollment => {
      if (!enrollment.enrolled_at) return;
      const enrollDate = parseISO(enrollment.enrolled_at);
      const key = format(enrollDate, 'MMM yyyy');
      
      if (!cohorts[key]) cohorts[key] = { total: 0, retained: 0 };
      cohorts[key].total++;
      
      // Consider retained if active or completed with progress > 50%
      if ((enrollment.status === 'active' || enrollment.status === 'completed') && 
          (enrollment.progress_percent || 0) > 50) {
        cohorts[key].retained++;
      }
    });
    
    return Object.entries(cohorts).map(([month, data]) => ({
      month,
      retentionRate: data.total > 0 ? Math.round((data.retained / data.total) * 100) : 0,
      total: data.total,
      retained: data.retained,
    }));
  })();

  // Calculate completion rates by cohort
  const completionRates = (() => {
    if (!enrollmentData) return [];
    
    const cohorts: Record<string, { total: number; completed: number }> = {};
    
    enrollmentData.forEach(enrollment => {
      if (!enrollment.enrolled_at) return;
      const enrollDate = parseISO(enrollment.enrolled_at);
      const key = format(enrollDate, 'MMM yyyy');
      
      if (!cohorts[key]) cohorts[key] = { total: 0, completed: 0 };
      cohorts[key].total++;
      if (enrollment.status === 'completed') cohorts[key].completed++;
    });
    
    return Object.entries(cohorts).map(([month, data]) => ({
      month,
      completionRate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
      total: data.total,
      completed: data.completed,
    }));
  })();

  // Summary stats
  const summaryStats = (() => {
    if (!enrollmentData) return { total: 0, active: 0, completed: 0, avgProgress: 0 };
    
    const total = enrollmentData.length;
    const active = enrollmentData.filter(e => e.status === 'active').length;
    const completed = enrollmentData.filter(e => e.status === 'completed').length;
    const avgProgress = total > 0 
      ? Math.round(enrollmentData.reduce((acc, e) => acc + (e.progress_percent || 0), 0) / total)
      : 0;
    
    return { total, active, completed, avgProgress };
  })();

  if (courseIds.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No courses to analyze</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Select course" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Courses</SelectItem>
            {courses?.map(course => (
              <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Select value={timePeriod} onValueChange={(v) => setTimePeriod(v as '3m' | '6m' | '12m')}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3m">Last 3 months</SelectItem>
            <SelectItem value="6m">Last 6 months</SelectItem>
            <SelectItem value="12m">Last 12 months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{summaryStats.total}</p>
                <p className="text-sm text-muted-foreground">Total Enrolled</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-chart-2" />
              <div>
                <p className="text-2xl font-bold">{summaryStats.active}</p>
                <p className="text-sm text-muted-foreground">Active Learners</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Award className="h-8 w-8 text-chart-3" />
              <div>
                <p className="text-2xl font-bold">{summaryStats.completed}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-chart-4" />
              <div>
                <p className="text-2xl font-bold">{summaryStats.avgProgress}%</p>
                <p className="text-sm text-muted-foreground">Avg Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="enrollment">
        <TabsList>
          <TabsTrigger value="enrollment">Enrollment Trends</TabsTrigger>
          <TabsTrigger value="retention">Retention Rates</TabsTrigger>
          <TabsTrigger value="completion">Completion Rates</TabsTrigger>
        </TabsList>

        <TabsContent value="enrollment">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Enrollment & Progress</CardTitle>
              <CardDescription>Cohort enrollment and average progress by month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cohortData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="enrolled" name="Enrolled" fill="hsl(var(--primary))" />
                    <Bar yAxisId="left" dataKey="active" name="Active" fill="hsl(var(--chart-2))" />
                    <Bar yAxisId="left" dataKey="completed" name="Completed" fill="hsl(var(--chart-3))" />
                    <Line yAxisId="right" type="monotone" dataKey="avgProgress" name="Avg Progress %" stroke="hsl(var(--chart-4))" strokeWidth={2} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="retention">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Retention Rates</CardTitle>
              <CardDescription>Percentage of students who remain engaged (&gt;50% progress)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={retentionData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        name === 'retentionRate' ? `${value}%` : value,
                        name === 'retentionRate' ? 'Retention Rate' : name
                      ]}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="retentionRate" 
                      name="Retention Rate" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      dot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid gap-2 grid-cols-2 md:grid-cols-4">
                {retentionData.map(data => (
                  <div key={data.month} className="text-center p-2 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">{data.month}</p>
                    <p className="text-lg font-bold">{data.retentionRate}%</p>
                    <p className="text-xs text-muted-foreground">{data.retained}/{data.total} retained</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="completion">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Completion Rates</CardTitle>
              <CardDescription>Course completion rate by enrollment month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={completionRates}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      formatter={(value: number) => [`${value}%`, 'Completion Rate']}
                    />
                    <Legend />
                    <Bar 
                      dataKey="completionRate" 
                      name="Completion Rate" 
                      fill="hsl(var(--chart-3))"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
