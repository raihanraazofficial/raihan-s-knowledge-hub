import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { Users, Clock, TrendingUp, BookOpen, Award, Target } from 'lucide-react';
import { format, subDays, startOfDay, differenceInDays } from 'date-fns';
import { AdminAIInsights } from '@/components/ai/AdminAIInsights';

export default function AdminEngagementAnalytics() {
  // Fetch lesson progress data for heatmap and engagement
  const { data: lessonProgress, isLoading: progressLoading } = useQuery({
    queryKey: ['lesson-progress-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lesson_progress')
        .select('*, course_lessons(title, course_id, courses(title))')
        .order('completed_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch enrollments for retention analysis
  const { data: enrollments, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ['enrollments-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select('*, courses(title, duration_hours)')
        .order('enrolled_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch quiz attempts for engagement metrics
  const { data: quizAttempts, isLoading: quizLoading } = useQuery({
    queryKey: ['quiz-attempts-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Calculate daily activity for last 30 days
  const dailyActivity = (() => {
    if (!lessonProgress) return [];
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = startOfDay(subDays(new Date(), 29 - i));
      return {
        date: format(date, 'MMM d'),
        fullDate: date,
        completions: 0,
      };
    });

    lessonProgress.forEach((progress) => {
      if (progress.completed_at) {
        const progressDate = startOfDay(new Date(progress.completed_at));
        const dayIndex = last30Days.findIndex(
          (d) => d.fullDate.getTime() === progressDate.getTime()
        );
        if (dayIndex >= 0) {
          last30Days[dayIndex].completions++;
        }
      }
    });

    return last30Days;
  })();

  // Calculate lesson completion heatmap data
  const lessonHeatmap = (() => {
    if (!lessonProgress) return [];
    const lessonCounts: Record<string, { title: string; completions: number; courseTitle: string }> = {};
    
    lessonProgress.forEach((progress) => {
      const lesson = progress.course_lessons as any;
      if (lesson && progress.completed) {
        const key = progress.lesson_id;
        if (!lessonCounts[key]) {
          lessonCounts[key] = {
            title: lesson.title || 'Unknown',
            courseTitle: lesson.courses?.title || 'Unknown Course',
            completions: 0,
          };
        }
        lessonCounts[key].completions++;
      }
    });

    return Object.entries(lessonCounts)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.completions - a.completions)
      .slice(0, 10);
  })();

  // Calculate retention rates
  const retentionMetrics = (() => {
    if (!enrollments) return { overall: 0, weekOne: 0, monthOne: 0, completed: 0 };
    
    const total = enrollments.length;
    if (total === 0) return { overall: 0, weekOne: 0, monthOne: 0, completed: 0 };

    const completed = enrollments.filter((e) => e.status === 'completed').length;
    const active = enrollments.filter((e) => e.status === 'active').length;
    
    // Week 1 retention (students who did something after first week)
    const weekOneActive = enrollments.filter((e) => {
      if (!e.enrolled_at) return false;
      const enrolledDate = new Date(e.enrolled_at);
      const daysSinceEnroll = differenceInDays(new Date(), enrolledDate);
      return daysSinceEnroll >= 7 && (e.progress_percent || 0) > 0;
    }).length;
    
    const weekOneTotal = enrollments.filter((e) => {
      if (!e.enrolled_at) return false;
      const daysSinceEnroll = differenceInDays(new Date(), new Date(e.enrolled_at));
      return daysSinceEnroll >= 7;
    }).length;

    // Month 1 retention
    const monthOneActive = enrollments.filter((e) => {
      if (!e.enrolled_at) return false;
      const daysSinceEnroll = differenceInDays(new Date(), new Date(e.enrolled_at));
      return daysSinceEnroll >= 30 && (e.progress_percent || 0) > 10;
    }).length;

    const monthOneTotal = enrollments.filter((e) => {
      if (!e.enrolled_at) return false;
      const daysSinceEnroll = differenceInDays(new Date(), new Date(e.enrolled_at));
      return daysSinceEnroll >= 30;
    }).length;

    return {
      overall: total > 0 ? Math.round(((active + completed) / total) * 100) : 0,
      weekOne: weekOneTotal > 0 ? Math.round((weekOneActive / weekOneTotal) * 100) : 0,
      monthOne: monthOneTotal > 0 ? Math.round((monthOneActive / monthOneTotal) * 100) : 0,
      completed: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  })();

  // Engagement metrics
  const engagementMetrics = (() => {
    const totalLessonsCompleted = lessonProgress?.filter((p) => p.completed).length || 0;
    const totalQuizAttempts = quizAttempts?.length || 0;
    const quizPassRate = quizAttempts?.length
      ? Math.round((quizAttempts.filter((a) => a.passed).length / quizAttempts.length) * 100)
      : 0;
    const avgProgress = enrollments?.length
      ? Math.round(enrollments.reduce((acc, e) => acc + (e.progress_percent || 0), 0) / enrollments.length)
      : 0;

    return {
      totalLessonsCompleted,
      totalQuizAttempts,
      quizPassRate,
      avgProgress,
    };
  })();

  const isLoading = progressLoading || enrollmentsLoading || quizLoading;

  const heatmapColors = ['#22c55e', '#16a34a', '#15803d', '#166534', '#14532d'];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Engagement Analytics</h2>
        <p className="text-muted-foreground">Student engagement metrics, completion heatmaps, and retention rates</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{engagementMetrics.totalLessonsCompleted}</p>
                <p className="text-sm text-muted-foreground">Lessons Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{engagementMetrics.totalQuizAttempts}</p>
                <p className="text-sm text-muted-foreground">Quiz Attempts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Award className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{engagementMetrics.quizPassRate}%</p>
                <p className="text-sm text-muted-foreground">Quiz Pass Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{engagementMetrics.avgProgress}%</p>
                <p className="text-sm text-muted-foreground">Avg. Course Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Daily Lesson Completions (30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyActivity}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completions"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.2}
                    name="Completions"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Retention Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Student Retention Rates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Overall Retention</span>
                <span className="font-medium">{retentionMetrics.overall}%</span>
              </div>
              <Progress value={retentionMetrics.overall} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Week 1 Retention</span>
                <span className="font-medium">{retentionMetrics.weekOne}%</span>
              </div>
              <Progress value={retentionMetrics.weekOne} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Month 1 Retention</span>
                <span className="font-medium">{retentionMetrics.monthOne}%</span>
              </div>
              <Progress value={retentionMetrics.monthOne} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Course Completion Rate</span>
                <span className="font-medium">{retentionMetrics.completed}%</span>
              </div>
              <Progress value={retentionMetrics.completed} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lesson Completion Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle>Lesson Completion Heatmap (Top 10)</CardTitle>
        </CardHeader>
        <CardContent>
          {lessonHeatmap.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No lesson completion data available</p>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lessonHeatmap}
                  layout="vertical"
                  margin={{ left: 20, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="title"
                    width={150}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value) => value.length > 20 ? value.substring(0, 20) + '...' : value}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string, props: any) => [
                      `${value} completions`,
                      props.payload.courseTitle,
                    ]}
                  />
                  <Bar dataKey="completions" radius={[0, 4, 4, 0]}>
                    {lessonHeatmap.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={heatmapColors[Math.min(Math.floor(entry.completions / 5), 4)]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Insights */}
      <AdminAIInsights
        analyticsType="engagement"
        data={{
          engagementMetrics,
          retentionMetrics,
          topLessons: lessonHeatmap.slice(0, 5).map(l => ({ title: l.title, completions: l.completions })),
          totalEnrollments: enrollments?.length || 0,
          activeStudents: enrollments?.filter(e => e.status === 'active').length || 0,
          completedStudents: enrollments?.filter(e => e.status === 'completed').length || 0,
        }}
      />
    </div>
  );
}
