import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import {
  BookOpen,
  Users,
  GraduationCap,
  Award,
  TrendingUp,
  BarChart3,
  Clock,
  CheckCircle,
} from 'lucide-react';

export default function TeacherDashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Check if user has teacher role
  const { data: hasRole, isLoading: roleLoading } = useQuery({
    queryKey: ['user-role-teacher', user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .in('role', ['teacher', 'admin']);
      if (error) throw error;
      return data && data.length > 0;
    },
    enabled: !!user,
  });

  // Fetch teacher's assigned courses
  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ['teacher-courses', user?.id],
    queryFn: async () => {
      if (!user) return [];
      // Get courses assigned to this teacher, or all if admin
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .single();
      
      const isAdmin = !!roleData;
      
      if (isAdmin) {
        const { data, error } = await supabase
          .from('courses')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('courses')
          .select('*')
          .eq('teacher_id', user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      }
    },
    enabled: !!user && hasRole,
  });

  // Fetch enrollment stats for teacher's courses
  const { data: enrollmentStats } = useQuery({
    queryKey: ['teacher-enrollment-stats', user?.id, courses],
    queryFn: async () => {
      if (!courses || courses.length === 0) return [];
      const courseIds = courses.map(c => c.id);
      const { data, error } = await supabase
        .from('student_course_analytics')
        .select('*')
        .in('course_id', courseIds);
      if (error) throw error;
      return data;
    },
    enabled: !!user && hasRole && !!courses && courses.length > 0,
  });

  // Fetch overall stats for teacher's courses
  const { data: stats } = useQuery({
    queryKey: ['teacher-stats', user?.id, courses],
    queryFn: async () => {
      if (!courses || courses.length === 0) {
        return { totalStudents: 0, activeStudents: 0, completedCourses: 0, totalCertificates: 0 };
      }
      
      const courseIds = courses.map(c => c.id);
      
      const { count: totalStudents } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .in('course_id', courseIds);

      const { count: activeStudents } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .in('course_id', courseIds)
        .eq('status', 'active');

      const { count: completedCourses } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .in('course_id', courseIds)
        .eq('status', 'completed');

      const { count: totalCertificates } = await supabase
        .from('certificates')
        .select('*', { count: 'exact', head: true })
        .in('course_id', courseIds);

      return {
        totalStudents: totalStudents || 0,
        activeStudents: activeStudents || 0,
        completedCourses: completedCourses || 0,
        totalCertificates: totalCertificates || 0,
      };
    },
    enabled: !!user && hasRole && !!courses,
  });

  // Fetch recent quiz activity
  const { data: recentQuizzes } = useQuery({
    queryKey: ['teacher-recent-quizzes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select(`
          *,
          course_lessons (title, course_id)
        `)
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
    enabled: !!user && hasRole,
  });

  if (authLoading || roleLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-48 mb-8" />
          <div className="grid gap-6 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!hasRole) {
    return (
      <Layout>
        <div className="container py-12 text-center">
          <GraduationCap className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-4">You need teacher permissions to access this page.</p>
          <Button asChild>
            <Link to="/">Go Home</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  // Group enrollments by course
  const courseStats = courses?.map(course => {
    const courseEnrollments = enrollmentStats?.filter(e => e.course_id === course.id) || [];
    const avgProgress = courseEnrollments.length > 0
      ? courseEnrollments.reduce((acc, e) => acc + (e.progress_percent || 0), 0) / courseEnrollments.length
      : 0;
    const completed = courseEnrollments.filter(e => e.enrollment_status === 'completed').length;
    
    return {
      ...course,
      enrollments: courseEnrollments.length,
      avgProgress,
      completed,
    };
  }) || [];

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Teacher Dashboard</h1>
              <p className="text-muted-foreground">Manage courses and track student progress</p>
            </div>
            <Button asChild>
              <Link to="/admin/courses/new">
                <BookOpen className="h-4 w-4 mr-2" />
                New Course
              </Link>
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalStudents || 0}</p>
                    <p className="text-sm text-muted-foreground">Total Students</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-green-500/10">
                    <TrendingUp className="h-6 w-6 text-green-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.activeStudents || 0}</p>
                    <p className="text-sm text-muted-foreground">Active Learners</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-amber-500/10">
                    <CheckCircle className="h-6 w-6 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.completedCourses || 0}</p>
                    <p className="text-sm text-muted-foreground">Completions</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-purple-500/10">
                    <Award className="h-6 w-6 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats?.totalCertificates || 0}</p>
                    <p className="text-sm text-muted-foreground">Certificates</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="courses" className="space-y-6">
            <TabsList>
              <TabsTrigger value="courses" className="gap-2">
                <BookOpen className="h-4 w-4" />
                Courses
              </TabsTrigger>
              <TabsTrigger value="students" className="gap-2">
                <Users className="h-4 w-4" />
                Students
              </TabsTrigger>
              <TabsTrigger value="quizzes" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                Quiz Activity
              </TabsTrigger>
            </TabsList>

            <TabsContent value="courses" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {courseStats.map((course) => (
                  <Card key={course.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg line-clamp-1">{course.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Enrolled</span>
                          <span className="font-medium">{course.enrollments} students</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Avg Progress</span>
                            <span className="font-medium">{Math.round(course.avgProgress)}%</span>
                          </div>
                          <Progress value={course.avgProgress} />
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Completed</span>
                          <span className="font-medium">{course.completed}</span>
                        </div>
                        <Button variant="outline" className="w-full" asChild>
                          <Link to={`/admin/courses/${course.id}`}>
                            Manage Course
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              {courseStats.length === 0 && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No courses yet</h3>
                    <p className="text-muted-foreground mb-4">Create your first course to get started</p>
                    <Button asChild>
                      <Link to="/admin/courses/new">Create Course</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="students">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Enrollments</CardTitle>
                </CardHeader>
                <CardContent>
                  {enrollmentStats && enrollmentStats.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Student</TableHead>
                          <TableHead>Course</TableHead>
                          <TableHead>Progress</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Enrolled</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {enrollmentStats.slice(0, 20).map((enrollment: any) => (
                          <TableRow key={enrollment.enrollment_id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{enrollment.student_name || 'Unknown'}</p>
                                <p className="text-xs text-muted-foreground">{enrollment.student_email}</p>
                              </div>
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate">
                              {enrollment.course_title}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Progress value={enrollment.progress_percent || 0} className="w-16" />
                                <span className="text-sm">{enrollment.progress_percent || 0}%</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={enrollment.enrollment_status === 'completed' ? 'default' : 'secondary'}>
                                {enrollment.enrollment_status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {enrollment.enrolled_at ? new Date(enrollment.enrolled_at).toLocaleDateString() : '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No student enrollments yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="quizzes">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Quiz Attempts</CardTitle>
                </CardHeader>
                <CardContent>
                  {recentQuizzes && recentQuizzes.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Lesson</TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Result</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentQuizzes.map((attempt: any) => (
                          <TableRow key={attempt.id}>
                            <TableCell>{attempt.course_lessons?.title || 'Unknown'}</TableCell>
                            <TableCell>{attempt.score}%</TableCell>
                            <TableCell>
                              <Badge variant={attempt.passed ? 'default' : 'destructive'}>
                                {attempt.passed ? 'Passed' : 'Failed'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {new Date(attempt.created_at).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No quiz attempts yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
}