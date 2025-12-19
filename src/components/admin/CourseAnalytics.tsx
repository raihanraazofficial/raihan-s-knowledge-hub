import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { format, subDays, startOfDay } from 'date-fns';
import { TrendingUp, Users, Award, Target } from 'lucide-react';

interface CourseAnalyticsProps {
  courseId: string;
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

export function CourseAnalytics({ courseId }: CourseAnalyticsProps) {
  // Fetch enrollment trends (last 30 days)
  const { data: enrollmentTrends, isLoading: enrollmentLoading } = useQuery({
    queryKey: ['course-enrollment-trends', courseId],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
      const { data, error } = await supabase
        .from('enrollments')
        .select('enrolled_at')
        .eq('course_id', courseId)
        .gte('enrolled_at', thirtyDaysAgo)
        .order('enrolled_at');
      if (error) throw error;
      
      // Group by date
      const groupedByDate: Record<string, number> = {};
      for (let i = 29; i >= 0; i--) {
        const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
        groupedByDate[date] = 0;
      }
      
      data?.forEach(enrollment => {
        if (enrollment.enrolled_at) {
          const date = format(new Date(enrollment.enrolled_at), 'yyyy-MM-dd');
          if (groupedByDate[date] !== undefined) {
            groupedByDate[date]++;
          }
        }
      });
      
      return Object.entries(groupedByDate).map(([date, count]) => ({
        date: format(new Date(date), 'MMM d'),
        enrollments: count,
      }));
    },
  });

  // Fetch completion rates
  const { data: completionStats, isLoading: completionLoading } = useQuery({
    queryKey: ['course-completion-stats', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select('status, progress_percent')
        .eq('course_id', courseId);
      if (error) throw error;
      
      const total = data?.length || 0;
      const completed = data?.filter(e => e.status === 'completed').length || 0;
      const inProgress = data?.filter(e => e.status === 'active').length || 0;
      const notStarted = data?.filter(e => (e.progress_percent || 0) === 0).length || 0;
      
      const progressDistribution = [
        { name: '0-25%', value: data?.filter(e => (e.progress_percent || 0) <= 25).length || 0 },
        { name: '26-50%', value: data?.filter(e => (e.progress_percent || 0) > 25 && (e.progress_percent || 0) <= 50).length || 0 },
        { name: '51-75%', value: data?.filter(e => (e.progress_percent || 0) > 50 && (e.progress_percent || 0) <= 75).length || 0 },
        { name: '76-100%', value: data?.filter(e => (e.progress_percent || 0) > 75).length || 0 },
      ];
      
      return {
        total,
        completed,
        inProgress,
        notStarted,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        progressDistribution,
      };
    },
  });

  // Fetch quiz performance
  const { data: quizStats, isLoading: quizLoading } = useQuery({
    queryKey: ['course-quiz-stats', courseId],
    queryFn: async () => {
      // First get lesson IDs for this course
      const { data: lessons, error: lessonError } = await supabase
        .from('course_lessons')
        .select('id, title')
        .eq('course_id', courseId);
      if (lessonError) throw lessonError;
      
      if (!lessons || lessons.length === 0) return { lessonStats: [], avgScore: 0, passRate: 0 };
      
      const lessonIds = lessons.map(l => l.id);
      
      // Get quiz attempts for these lessons
      const { data: attempts, error: attemptError } = await supabase
        .from('quiz_attempts')
        .select('lesson_id, score, passed')
        .in('lesson_id', lessonIds);
      if (attemptError) throw attemptError;
      
      // Calculate stats per lesson
      const lessonStats = lessons.map(lesson => {
        const lessonAttempts = attempts?.filter(a => a.lesson_id === lesson.id) || [];
        const avgScore = lessonAttempts.length > 0
          ? Math.round(lessonAttempts.reduce((acc, a) => acc + (a.score || 0), 0) / lessonAttempts.length)
          : 0;
        const passRate = lessonAttempts.length > 0
          ? Math.round((lessonAttempts.filter(a => a.passed).length / lessonAttempts.length) * 100)
          : 0;
        
        return {
          lesson: lesson.title.length > 20 ? lesson.title.substring(0, 20) + '...' : lesson.title,
          avgScore,
          passRate,
          attempts: lessonAttempts.length,
        };
      }).filter(s => s.attempts > 0);
      
      // Overall stats
      const totalAttempts = attempts?.length || 0;
      const avgScore = totalAttempts > 0
        ? Math.round(attempts!.reduce((acc, a) => acc + (a.score || 0), 0) / totalAttempts)
        : 0;
      const passRate = totalAttempts > 0
        ? Math.round((attempts!.filter(a => a.passed).length / totalAttempts) * 100)
        : 0;
      
      return { lessonStats, avgScore, passRate, totalAttempts };
    },
  });

  if (enrollmentLoading || completionLoading || quizLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-4 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[200px] w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completionStats?.total || 0}</p>
                <p className="text-sm text-muted-foreground">Total Enrolled</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-green-500/10">
                <Award className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completionStats?.completionRate || 0}%</p>
                <p className="text-sm text-muted-foreground">Completion Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-amber-500/10">
                <Target className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{quizStats?.avgScore || 0}%</p>
                <p className="text-sm text-muted-foreground">Avg Quiz Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-purple-500/10">
                <TrendingUp className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{quizStats?.passRate || 0}%</p>
                <p className="text-sm text-muted-foreground">Quiz Pass Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Enrollment Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Enrollment Trends (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={enrollmentTrends}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="enrollments" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Progress Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Student Progress Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={completionStats?.progressDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {completionStats?.progressDistribution?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Quiz Performance by Lesson */}
        {quizStats?.lessonStats && quizStats.lessonStats.length > 0 && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Quiz Performance by Lesson</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={quizStats.lessonStats} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis 
                    type="category" 
                    dataKey="lesson" 
                    tick={{ fontSize: 11 }} 
                    width={150}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="avgScore" name="Avg Score %" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="passRate" name="Pass Rate %" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}