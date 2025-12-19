import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, BookOpen, TrendingUp, Award, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export function StudentProgressTracking() {
  const { data: enrollmentStats, isLoading: enrollmentLoading } = useQuery({
    queryKey: ['admin-enrollment-stats'],
    queryFn: async () => {
      const { data: enrollments, error } = await supabase
        .from('enrollments')
        .select(`
          id,
          status,
          progress_percent,
          enrolled_at,
          completed_at,
          user_id,
          course_id,
          courses (title)
        `)
        .order('enrolled_at', { ascending: false });
      if (error) throw error;
      return enrollments;
    },
  });

  const { data: courseProgress, isLoading: courseLoading } = useQuery({
    queryKey: ['admin-course-progress'],
    queryFn: async () => {
      const { data: courses, error } = await supabase
        .from('courses')
        .select('id, title, students_count');
      if (error) throw error;

      const courseStats = await Promise.all(
        (courses || []).map(async (course) => {
          const { data: enrollments } = await supabase
            .from('enrollments')
            .select('progress_percent, status')
            .eq('course_id', course.id);

          const totalEnrollments = enrollments?.length || 0;
          const completedCount = enrollments?.filter(e => e.status === 'completed').length || 0;
          const avgProgress = totalEnrollments > 0
            ? Math.round(enrollments!.reduce((sum, e) => sum + (e.progress_percent || 0), 0) / totalEnrollments)
            : 0;

          return {
            courseId: course.id,
            title: course.title,
            totalEnrollments,
            completedCount,
            avgProgress,
            completionRate: totalEnrollments > 0 ? Math.round((completedCount / totalEnrollments) * 100) : 0,
          };
        })
      );

      return courseStats.filter(c => c.totalEnrollments > 0);
    },
  });

  const { data: recentActivity } = useQuery({
    queryKey: ['admin-recent-activity'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lesson_progress')
        .select(`
          id,
          completed,
          completed_at,
          user_id,
          lesson_id,
          course_lessons (
            title,
            courses (title)
          )
        `)
        .eq('completed', true)
        .order('completed_at', { ascending: false })
        .limit(10);
      if (error) throw error;

      // Get profile names
      const userIds = [...new Set(data?.map(d => d.user_id) || [])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data?.map(item => ({
        ...item,
        profile: profileMap.get(item.user_id),
      }));
    },
  });

  if (enrollmentLoading || courseLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const totalEnrollments = enrollmentStats?.length || 0;
  const activeEnrollments = enrollmentStats?.filter(e => e.status === 'active').length || 0;
  const completedEnrollments = enrollmentStats?.filter(e => e.status === 'completed').length || 0;
  const avgProgress = totalEnrollments > 0
    ? Math.round(enrollmentStats!.reduce((sum, e) => sum + (e.progress_percent || 0), 0) / totalEnrollments)
    : 0;

  const statusData = [
    { name: 'Active', value: activeEnrollments, color: 'hsl(var(--primary))' },
    { name: 'Completed', value: completedEnrollments, color: 'hsl(142, 76%, 36%)' },
    { name: 'Pending', value: totalEnrollments - activeEnrollments - completedEnrollments, color: 'hsl(var(--muted-foreground))' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Enrollments</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEnrollments}</div>
            <p className="text-xs text-muted-foreground">Across all courses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Learners</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeEnrollments}</div>
            <p className="text-xs text-muted-foreground">Currently learning</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedEnrollments}</div>
            <p className="text-xs text-muted-foreground">Course completions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg. Progress</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgProgress}%</div>
            <Progress value={avgProgress} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Enrollment Status Pie Chart */}
        {statusData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Enrollment Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 mt-4">
                {statusData.map((entry, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-sm">{entry.name}: {entry.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Course Completion Rates */}
        {courseProgress && courseProgress.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Course Completion Rates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={courseProgress} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" domain={[0, 100]} className="text-xs" />
                    <YAxis 
                      dataKey="title" 
                      type="category" 
                      width={100} 
                      className="text-xs"
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip />
                    <Bar dataKey="completionRate" fill="hsl(var(--primary))" name="Completion %" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Course Progress Details */}
      {courseProgress && courseProgress.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progress by Course</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {courseProgress.map((course) => (
                <div key={course.courseId} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{course.title}</h4>
                    <div className="flex gap-2">
                      <Badge variant="outline">{course.totalEnrollments} enrolled</Badge>
                      <Badge variant="secondary">{course.completedCount} completed</Badge>
                    </div>
                  </div>
                  <div className="grid gap-2 md:grid-cols-2">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Avg. Progress</span>
                        <span className="font-medium">{course.avgProgress}%</span>
                      </div>
                      <Progress value={course.avgProgress} />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Completion Rate</span>
                        <span className="font-medium">{course.completionRate}%</span>
                      </div>
                      <Progress value={course.completionRate} className="bg-muted" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Learning Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivity && recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.map((activity: any) => (
                <div key={activity.id} className="flex items-center gap-3 p-3 border rounded-lg">
                  <div className="p-2 rounded-full bg-emerald-500/10">
                    <Award className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {activity.profile?.full_name || activity.profile?.email || 'Unknown User'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      Completed "{activity.course_lessons?.title}" in {activity.course_lessons?.courses?.title}
                    </p>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {activity.completed_at 
                      ? new Date(activity.completed_at).toLocaleDateString() 
                      : 'N/A'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No learning activity yet.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Empty State */}
      {totalEnrollments === 0 && (
        <Card className="p-8 text-center">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-2">No enrollments yet</h3>
          <p className="text-muted-foreground">
            Students will appear here once they enroll in courses.
          </p>
        </Card>
      )}
    </div>
  );
}
