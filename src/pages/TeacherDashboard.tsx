import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { StudentReportButton } from '@/components/teacher/StudentReportButton';
import { BulkReportExport } from '@/components/teacher/BulkReportExport';
import { CohortAnalytics } from '@/components/teacher/CohortAnalytics';
import { SendEmailDialog } from '@/components/teacher/SendEmailDialog';
import { BulkEnrollDialog } from '@/components/teacher/BulkEnrollDialog';
import { PaymentManagementDialog } from '@/components/teacher/PaymentManagementDialog';
import {
  BookOpen,
  Users,
  GraduationCap,
  Award,
  TrendingUp,
  BarChart3,
  CheckCircle,
  Plus,
  Edit,
  MessageSquare,
  FileText,
  Shield,
  ShieldOff,
  Download,
  XCircle,
  Eye,
  Mail,
  DollarSign,
  UserPlus,
} from 'lucide-react';

export default function TeacherDashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isNewCourseDialogOpen, setIsNewCourseDialogOpen] = useState(false);
  const [selectedCourseForStudents, setSelectedCourseForStudents] = useState<string | null>(null);
  const [certificateAction, setCertificateAction] = useState<{
    type: 'issue' | 'revoke';
    studentId: string;
    studentName: string;
    courseId: string;
    courseName: string;
  } | null>(null);
  const [accessAction, setAccessAction] = useState<{
    type: 'grant' | 'revoke';
    enrollmentId: string;
    studentName: string;
    courseName: string;
  } | null>(null);
  const [emailTarget, setEmailTarget] = useState<{
    email: string;
    name: string;
    courseName: string;
  } | null>(null);
  const [isBulkEnrollOpen, setIsBulkEnrollOpen] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<any>(null);
  
  // New course form state
  const [newCourse, setNewCourse] = useState({
    title: '',
    description: '',
    price: 0,
    is_featured: false,
  });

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

  // Fetch teacher's assigned courses (including courses where user is co-instructor)
  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ['teacher-courses', user?.id],
    queryFn: async () => {
      if (!user) return [];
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
        // Get courses where user is primary teacher OR co-instructor
        const [ownedResult, coTeachingResult] = await Promise.all([
          supabase
            .from('courses')
            .select('*')
            .eq('teacher_id', user.id),
          supabase
            .from('course_teachers')
            .select('course_id')
            .eq('user_id', user.id)
        ]);
        
        if (ownedResult.error) throw ownedResult.error;
        
        const ownedCourses = ownedResult.data || [];
        const coTeachingCourseIds = coTeachingResult.data?.map(ct => ct.course_id) || [];
        
        // Fetch co-teaching courses if any
        let coTeachingCourses: typeof ownedCourses = [];
        if (coTeachingCourseIds.length > 0) {
          const { data, error } = await supabase
            .from('courses')
            .select('*')
            .in('id', coTeachingCourseIds);
          if (error) throw error;
          coTeachingCourses = data || [];
        }
        
        // Merge and deduplicate
        const allCourses = [...ownedCourses, ...coTeachingCourses];
        const uniqueCourses = Array.from(new Map(allCourses.map(c => [c.id, c])).values());
        return uniqueCourses.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      }
    },
    enabled: !!user && hasRole,
  });

  // Fetch enrollment stats for teacher's courses
  const { data: enrollmentStats, isLoading: enrollmentLoading } = useQuery({
    queryKey: ['teacher-enrollment-stats', user?.id, courses?.map(c => c.id)],
    queryFn: async () => {
      if (!courses || courses.length === 0) return [];
      const courseIds = courses.map(c => c.id);
      const { data, error } = await supabase
        .from('student_course_analytics')
        .select('*')
        .in('course_id', courseIds)
        .limit(500); // Limit for performance
      if (error) throw error;
      return data;
    },
    enabled: !!user && hasRole && !!courses && courses.length > 0,
    staleTime: 30000, // Cache for 30 seconds
  });

  // Fetch overall stats for teacher's courses - parallelized
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['teacher-stats', user?.id, courses?.map(c => c.id)],
    queryFn: async () => {
      if (!courses || courses.length === 0) {
        return { totalStudents: 0, activeStudents: 0, completedCourses: 0, totalCertificates: 0 };
      }
      
      const courseIds = courses.map(c => c.id);
      
      // Run all count queries in parallel
      const [totalResult, activeResult, completedResult, certResult] = await Promise.all([
        supabase.from('enrollments').select('*', { count: 'exact', head: true }).in('course_id', courseIds),
        supabase.from('enrollments').select('*', { count: 'exact', head: true }).in('course_id', courseIds).eq('status', 'active'),
        supabase.from('enrollments').select('*', { count: 'exact', head: true }).in('course_id', courseIds).eq('status', 'completed'),
        supabase.from('certificates').select('*', { count: 'exact', head: true }).in('course_id', courseIds),
      ]);

      return {
        totalStudents: totalResult.count || 0,
        activeStudents: activeResult.count || 0,
        completedCourses: completedResult.count || 0,
        totalCertificates: certResult.count || 0,
      };
    },
    enabled: !!user && hasRole && !!courses,
    staleTime: 30000,
  });

  // Fetch recent quiz activity with student profiles - optimized
  const { data: recentQuizzes } = useQuery({
    queryKey: ['teacher-recent-quizzes', courses?.map(c => c.id)],
    queryFn: async () => {
      if (!courses || courses.length === 0) return [];
      const courseIds = courses.map(c => c.id);
      
      const { data: lessons } = await supabase
        .from('course_lessons')
        .select('id, course_id, title')
        .in('course_id', courseIds);
      
      if (!lessons || lessons.length === 0) return [];
      
      const lessonIds = lessons.map(l => l.id);
      
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('*')
        .in('lesson_id', lessonIds)
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      if (!data || data.length === 0) return [];
      
      // Get profiles for the quiz attempts
      const userIds = [...new Set(data.map(a => a.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);
      
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      const lessonMap = new Map(lessons.map(l => [l.id, l]));
      
      return data.map(attempt => ({
        ...attempt,
        profile: profileMap.get(attempt.user_id),
        lesson: lessonMap.get(attempt.lesson_id),
      }));
    },
    enabled: !!user && hasRole && !!courses && courses.length > 0,
    staleTime: 30000,
  });

  // Fetch certificates for teacher's courses
  const { data: certificates } = useQuery({
    queryKey: ['teacher-certificates', courses?.map(c => c.id)],
    queryFn: async () => {
      if (!courses || courses.length === 0) return [];
      const courseIds = courses.map(c => c.id);
      const { data, error } = await supabase
        .from('certificates')
        .select('*')
        .in('course_id', courseIds)
        .order('issued_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
    enabled: !!user && hasRole && !!courses && courses.length > 0,
    staleTime: 30000,
  });

  // Fetch quiz questions analytics
  const { data: questionAnalytics } = useQuery({
    queryKey: ['teacher-question-analytics', courses?.map(c => c.id)],
    queryFn: async () => {
      if (!courses || courses.length === 0) return [];
      const courseIds = courses.map(c => c.id);
      
      const { data: lessons } = await supabase
        .from('course_lessons')
        .select('id')
        .in('course_id', courseIds);
      
      if (!lessons || lessons.length === 0) return [];
      
      const lessonIds = lessons.map(l => l.id);
      
      const { data, error } = await supabase
        .from('question_analytics')
        .select('*')
        .in('lesson_id', lessonIds)
        .order('correct_rate', { ascending: true })
        .limit(10);
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && hasRole && !!courses && courses.length > 0,
    staleTime: 60000, // Cache longer - analytics don't change frequently
  });

  // Fetch lesson discussions - optimized
  const { data: discussions } = useQuery({
    queryKey: ['teacher-discussions', courses?.map(c => c.id)],
    queryFn: async () => {
      if (!courses || courses.length === 0) return [];
      const courseIds = courses.map(c => c.id);
      
      const { data: lessons } = await supabase
        .from('course_lessons')
        .select('id, title, course_id')
        .in('course_id', courseIds);
      
      if (!lessons || lessons.length === 0) return [];
      
      const lessonIds = lessons.map(l => l.id);
      
      const { data, error } = await supabase
        .from('lesson_discussions')
        .select('*')
        .in('lesson_id', lessonIds)
        .is('parent_id', null)
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      if (!data || data.length === 0) return [];
      
      // Get profiles and reply counts in parallel
      const userIds = [...new Set(data.map(d => d.user_id))];
      const discussionIds = data.map(d => d.id);
      
      const [profilesResult, repliesResult] = await Promise.all([
        supabase.from('profiles').select('id, full_name').in('id', userIds),
        supabase.from('lesson_discussions').select('parent_id').in('parent_id', discussionIds)
      ]);
      
      const profileMap = new Map(profilesResult.data?.map(p => [p.id, p]) || []);
      const lessonMap = new Map(lessons.map(l => [l.id, l]));
      
      const replyCountMap = new Map<string, number>();
      repliesResult.data?.forEach(r => {
        if (r.parent_id) {
          replyCountMap.set(r.parent_id, (replyCountMap.get(r.parent_id) || 0) + 1);
        }
      });
      
      return data.map(discussion => ({
        ...discussion,
        profile: profileMap.get(discussion.user_id),
        lesson: lessonMap.get(discussion.lesson_id),
        replyCount: replyCountMap.get(discussion.id) || 0,
      }));
    },
    enabled: !!user && hasRole && !!courses && courses.length > 0,
    staleTime: 30000,
  });

  // Create course mutation
  const createCourseMutation = useMutation({
    mutationFn: async (courseData: typeof newCourse) => {
      const slug = courseData.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      
      const { data, error } = await supabase
        .from('courses')
        .insert({
          title: courseData.title,
          description: courseData.description,
          price: courseData.price,
          is_featured: courseData.is_featured,
          slug,
          teacher_id: user?.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
      toast({ title: 'Course created successfully!' });
      setIsNewCourseDialogOpen(false);
      setNewCourse({ title: '', description: '', price: 0, is_featured: false });
      navigate(`/admin/courses/${data.id}`);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create course', description: error.message, variant: 'destructive' });
    },
  });

  // Issue certificate mutation
  const issueCertificateMutation = useMutation({
    mutationFn: async ({ studentId, courseId }: { studentId: string; courseId: string }) => {
      // Get student and course info
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', studentId)
        .single();
      
      const { data: course } = await supabase
        .from('courses')
        .select('title')
        .eq('id', courseId)
        .single();
      
      // Generate certificate number
      const certNumber = `CERT-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      
      const { data, error } = await supabase
        .from('certificates')
        .insert({
          user_id: studentId,
          course_id: courseId,
          student_name: profile?.full_name || 'Student',
          course_title: course?.title || 'Course',
          certificate_number: certNumber,
          completion_date: new Date().toISOString().split('T')[0],
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-certificates'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-stats'] });
      toast({ title: 'Certificate issued successfully!' });
      setCertificateAction(null);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to issue certificate', description: error.message, variant: 'destructive' });
    },
  });

  // Revoke certificate mutation
  const revokeCertificateMutation = useMutation({
    mutationFn: async ({ studentId, courseId }: { studentId: string; courseId: string }) => {
      const { error } = await supabase
        .from('certificates')
        .update({ is_revoked: true, revoked_at: new Date().toISOString(), revoke_reason: 'Revoked by teacher' })
        .eq('user_id', studentId)
        .eq('course_id', courseId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-certificates'] });
      toast({ title: 'Certificate revoked' });
      setCertificateAction(null);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to revoke certificate', description: error.message, variant: 'destructive' });
    },
  });

  // Update enrollment access mutation
  const updateAccessMutation = useMutation({
    mutationFn: async ({ enrollmentId, status }: { enrollmentId: string; status: 'active' | 'suspended' }) => {
      const { error } = await supabase
        .from('enrollments')
        .update({ status })
        .eq('id', enrollmentId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-enrollment-stats'] });
      toast({ title: accessAction?.type === 'grant' ? 'Access granted' : 'Access revoked' });
      setAccessAction(null);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update access', description: error.message, variant: 'destructive' });
    },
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
      ? courseEnrollments.reduce((acc, e) => acc + (Number(e.progress_percent) || 0), 0) / courseEnrollments.length
      : 0;
    const completed = courseEnrollments.filter(e => e.enrollment_status === 'completed').length;
    const quizTaken = courseEnrollments.filter(e => (e.quiz_attempts || 0) > 0).length;
    const quizNotTaken = courseEnrollments.length - quizTaken;
    const avgQuizScore = courseEnrollments.filter(e => e.avg_quiz_score).length > 0
      ? courseEnrollments.reduce((acc, e) => acc + (Number(e.avg_quiz_score) || 0), 0) / courseEnrollments.filter(e => e.avg_quiz_score).length
      : 0;
    
    return {
      ...course,
      enrollments: courseEnrollments.length,
      avgProgress,
      completed,
      quizTaken,
      quizNotTaken,
      avgQuizScore,
    };
  }) || [];

  // Filter students for selected course
  const selectedCourseStudents = selectedCourseForStudents
    ? enrollmentStats?.filter(e => e.course_id === selectedCourseForStudents) || []
    : [];

  const selectedCourseInfo = courses?.find(c => c.id === selectedCourseForStudents);

  // Get existing certificates for a student-course combo
  const getStudentCertificate = (studentId: string, courseId: string) => {
    return certificates?.find(c => c.user_id === studentId && c.course_id === courseId && !c.is_revoked);
  };

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Teacher Dashboard</h1>
              <p className="text-muted-foreground">Manage courses and track student progress</p>
            </div>
            <Button onClick={() => setIsNewCourseDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Course
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 grid-cols-2 md:grid-cols-4 mb-8">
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
                  <div className="p-3 rounded-full bg-chart-2/10">
                    <TrendingUp className="h-6 w-6 text-chart-2" />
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
                  <div className="p-3 rounded-full bg-chart-3/10">
                    <CheckCircle className="h-6 w-6 text-chart-3" />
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
                  <div className="p-3 rounded-full bg-chart-4/10">
                    <Award className="h-6 w-6 text-chart-4" />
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
            <TabsList className="flex flex-wrap h-auto gap-1">
              <TabsTrigger value="courses" className="gap-2">
                <BookOpen className="h-4 w-4" />
                <span className="hidden sm:inline">Courses</span>
              </TabsTrigger>
              <TabsTrigger value="students" className="gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Students</span>
              </TabsTrigger>
              <TabsTrigger value="quizzes" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">Quiz Activity</span>
              </TabsTrigger>
              <TabsTrigger value="certificates" className="gap-2">
                <Award className="h-4 w-4" />
                <span className="hidden sm:inline">Certificates</span>
              </TabsTrigger>
              <TabsTrigger value="discussions" className="gap-2">
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">Discussions</span>
              </TabsTrigger>
              <TabsTrigger value="cohorts" className="gap-2">
                <TrendingUp className="h-4 w-4" />
                <span className="hidden sm:inline">Cohorts</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="courses" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {courseStats.map((course) => (
                  <Card key={course.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg line-clamp-1">{course.title}</CardTitle>
                      <CardDescription>
                        {course.enrollments} enrolled • {course.completed} completed
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Avg Progress</span>
                            <span className="font-medium">{Math.round(course.avgProgress)}%</span>
                          </div>
                          <Progress value={course.avgProgress} />
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-muted-foreground">Quiz taken:</span> {course.quizTaken}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Not taken:</span> {course.quizNotTaken}
                          </div>
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Avg Quiz Score:</span> {Math.round(course.avgQuizScore)}%
                          </div>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <Button variant="outline" className="flex-1" asChild>
                            <Link to={`/teacher/courses/${course.id}`}>
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Link>
                          </Button>
                          <Button 
                            variant="secondary" 
                            className="flex-1"
                            onClick={() => setSelectedCourseForStudents(course.id)}
                          >
                            <Users className="h-4 w-4 mr-1" />
                            Students
                          </Button>
                        </div>
                        <BulkReportExport
                          courseId={course.id}
                          courseName={course.title}
                          studentCount={course.enrollments}
                        />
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
                    <Button onClick={() => setIsNewCourseDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Course
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="students">
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle>Student Enrollments</CardTitle>
                      <CardDescription>View and manage student access</CardDescription>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        variant="outline"
                        onClick={() => setIsBulkEnrollOpen(true)}
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Bulk Enroll
                      </Button>
                      <Select
                        value={selectedCourseForStudents || 'all'}
                        onValueChange={(val) => setSelectedCourseForStudents(val === 'all' ? null : val)}
                      >
                        <SelectTrigger className="w-full sm:w-[200px]">
                          <SelectValue placeholder="Filter by course" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Courses</SelectItem>
                          {courses?.map(course => (
                            <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {(selectedCourseForStudents ? selectedCourseStudents : enrollmentStats)?.length ? (
                    <ScrollArea className="w-full">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Course</TableHead>
                            <TableHead>Progress</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Report</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(selectedCourseForStudents ? selectedCourseStudents : enrollmentStats)?.slice(0, 30).map((enrollment: any) => {
                            const hasCertificate = getStudentCertificate(enrollment.user_id, enrollment.course_id);
                            return (
                              <TableRow key={enrollment.enrollment_id}>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{enrollment.student_name || 'Unknown'}</p>
                                    <p className="text-xs text-muted-foreground">{enrollment.student_email}</p>
                                  </div>
                                </TableCell>
                                <TableCell className="max-w-[150px] truncate">
                                  {enrollment.course_title}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <Progress value={Number(enrollment.progress_percent) || 0} className="w-16" />
                                    <span className="text-sm">{enrollment.progress_percent || 0}%</span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge variant={enrollment.enrollment_status === 'completed' ? 'default' : enrollment.enrollment_status === 'suspended' ? 'destructive' : 'secondary'}>
                                    {enrollment.enrollment_status}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <StudentReportButton
                                    studentId={enrollment.user_id}
                                    courseId={enrollment.course_id}
                                    studentName={enrollment.student_name || 'Student'}
                                    courseName={enrollment.course_title || 'Course'}
                                  />
                                </TableCell>
                                <TableCell>
                                  <div className="flex gap-1 flex-wrap">
                                    {/* Email Button */}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      title="Send Email"
                                      onClick={() => setEmailTarget({
                                        email: enrollment.student_email,
                                        name: enrollment.student_name || 'Student',
                                        courseName: enrollment.course_title,
                                      })}
                                    >
                                      <Mail className="h-4 w-4" />
                                    </Button>
                                    {/* Payment Management */}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      title="Manage Payment"
                                      onClick={() => setPaymentTarget(enrollment)}
                                    >
                                      <DollarSign className="h-4 w-4" />
                                    </Button>
                                    {/* Certificate Actions */}
                                    {hasCertificate ? (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Revoke Certificate"
                                        onClick={() => setCertificateAction({
                                          type: 'revoke',
                                          studentId: enrollment.user_id,
                                          studentName: enrollment.student_name || 'Student',
                                          courseId: enrollment.course_id,
                                          courseName: enrollment.course_title,
                                        })}
                                      >
                                        <XCircle className="h-4 w-4" />
                                      </Button>
                                    ) : (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Issue Certificate"
                                        onClick={() => setCertificateAction({
                                          type: 'issue',
                                          studentId: enrollment.user_id,
                                          studentName: enrollment.student_name || 'Student',
                                          courseId: enrollment.course_id,
                                          courseName: enrollment.course_title,
                                        })}
                                      >
                                        <Award className="h-4 w-4" />
                                      </Button>
                                    )}
                                    {/* Access Actions */}
                                    {enrollment.enrollment_status === 'active' ? (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Revoke Access"
                                        onClick={() => setAccessAction({
                                          type: 'revoke',
                                          enrollmentId: enrollment.enrollment_id,
                                          studentName: enrollment.student_name || 'Student',
                                          courseName: enrollment.course_title,
                                        })}
                                      >
                                        <ShieldOff className="h-4 w-4" />
                                      </Button>
                                    ) : enrollment.enrollment_status === 'suspended' ? (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Grant Access"
                                        onClick={() => setAccessAction({
                                          type: 'grant',
                                          enrollmentId: enrollment.enrollment_id,
                                          studentName: enrollment.student_name || 'Student',
                                          courseName: enrollment.course_title,
                                        })}
                                      >
                                        <Shield className="h-4 w-4" />
                                      </Button>
                                    ) : null}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No student enrollments yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="quizzes" className="space-y-6">
              {/* Hardest Questions */}
              <Card>
                <CardHeader>
                  <CardTitle>Most Challenging Questions</CardTitle>
                  <CardDescription>Questions with lowest correct rate</CardDescription>
                </CardHeader>
                <CardContent>
                  {questionAnalytics && questionAnalytics.length > 0 ? (
                    <ScrollArea className="w-full">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Question</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Responses</TableHead>
                            <TableHead>Correct Rate</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {questionAnalytics.map((q: any) => (
                            <TableRow key={q.question_id}>
                              <TableCell className="max-w-[300px] truncate">{q.question}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{q.question_type}</Badge>
                              </TableCell>
                              <TableCell>{q.total_responses}</TableCell>
                              <TableCell>
                                <Badge variant={Number(q.correct_rate) < 50 ? 'destructive' : 'default'}>
                                  {Math.round(Number(q.correct_rate))}%
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No quiz data yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Quiz Attempts */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Quiz Attempts</CardTitle>
                </CardHeader>
                <CardContent>
                  {recentQuizzes && recentQuizzes.length > 0 ? (
                    <ScrollArea className="w-full">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Lesson</TableHead>
                            <TableHead>Score</TableHead>
                            <TableHead>Result</TableHead>
                            <TableHead>Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {recentQuizzes.map((attempt: any) => (
                            <TableRow key={attempt.id}>
                              <TableCell>{attempt.profile?.full_name || 'Unknown'}</TableCell>
                              <TableCell className="max-w-[150px] truncate">{attempt.lesson?.title || 'Unknown'}</TableCell>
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
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No quiz attempts yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="certificates">
              <Card>
                <CardHeader>
                  <CardTitle>Issued Certificates</CardTitle>
                  <CardDescription>Manage certificates for your courses</CardDescription>
                </CardHeader>
                <CardContent>
                  {certificates && certificates.length > 0 ? (
                    <ScrollArea className="w-full">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Course</TableHead>
                            <TableHead>Certificate #</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Issued</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {certificates.map((cert: any) => (
                            <TableRow key={cert.id}>
                              <TableCell>{cert.student_name}</TableCell>
                              <TableCell className="max-w-[150px] truncate">{cert.course_title}</TableCell>
                              <TableCell className="font-mono text-xs">{cert.certificate_number}</TableCell>
                              <TableCell>
                                <Badge variant={cert.is_revoked ? 'destructive' : 'default'}>
                                  {cert.is_revoked ? 'Revoked' : 'Active'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {new Date(cert.issued_at).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link to={`/certificate/${cert.certificate_number}`}>
                                      <Eye className="h-4 w-4" />
                                    </Link>
                                  </Button>
                                  {!cert.is_revoked && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setCertificateAction({
                                        type: 'revoke',
                                        studentId: cert.user_id,
                                        studentName: cert.student_name,
                                        courseId: cert.course_id,
                                        courseName: cert.course_title,
                                      })}
                                    >
                                      <XCircle className="h-4 w-4" />
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No certificates issued yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="discussions">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Discussions</CardTitle>
                  <CardDescription>Student questions and discussions from your courses</CardDescription>
                </CardHeader>
                <CardContent>
                  {discussions && discussions.length > 0 ? (
                    <div className="space-y-4">
                      {discussions.map((discussion: any) => (
                        <div key={discussion.id} className="border rounded-lg p-4 space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium">{discussion.profile?.full_name || 'Anonymous'}</p>
                              <p className="text-xs text-muted-foreground">
                                in {discussion.lesson?.title} • {new Date(discussion.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">
                                <MessageSquare className="h-3 w-3 mr-1" />
                                {discussion.replyCount}
                              </Badge>
                              {discussion.is_answer && (
                                <Badge variant="default">Answered</Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-sm line-clamp-2">{discussion.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No discussions yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="cohorts">
              <CohortAnalytics courseIds={courses?.map(c => c.id) || []} />
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* New Course Dialog */}
      <Dialog open={isNewCourseDialogOpen} onOpenChange={setIsNewCourseDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Course</DialogTitle>
            <DialogDescription>Add a new course to your teaching portfolio</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Course Title</Label>
              <Input
                id="title"
                value={newCourse.title}
                onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                placeholder="e.g., Introduction to React"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={newCourse.description}
                onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                placeholder="What will students learn?"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Price (৳)</Label>
              <Input
                id="price"
                type="number"
                min={0}
                value={newCourse.price}
                onChange={(e) => setNewCourse({ ...newCourse, price: Number(e.target.value) })}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="featured"
                checked={newCourse.is_featured}
                onCheckedChange={(checked) => setNewCourse({ ...newCourse, is_featured: checked })}
              />
              <Label htmlFor="featured">Featured Course</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewCourseDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={() => createCourseMutation.mutate(newCourse)}
              disabled={!newCourse.title || createCourseMutation.isPending}
            >
              {createCourseMutation.isPending ? 'Creating...' : 'Create Course'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Certificate Action Dialog */}
      <AlertDialog open={!!certificateAction} onOpenChange={() => setCertificateAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {certificateAction?.type === 'issue' ? 'Issue Certificate' : 'Revoke Certificate'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {certificateAction?.type === 'issue'
                ? `Issue a certificate to ${certificateAction.studentName} for "${certificateAction.courseName}"?`
                : `Revoke the certificate from ${certificateAction?.studentName} for "${certificateAction?.courseName}"? This action cannot be undone.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (certificateAction?.type === 'issue') {
                  issueCertificateMutation.mutate({
                    studentId: certificateAction.studentId,
                    courseId: certificateAction.courseId,
                  });
                } else if (certificateAction) {
                  revokeCertificateMutation.mutate({
                    studentId: certificateAction.studentId,
                    courseId: certificateAction.courseId,
                  });
                }
              }}
            >
              {certificateAction?.type === 'issue' ? 'Issue Certificate' : 'Revoke Certificate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Access Action Dialog */}
      <AlertDialog open={!!accessAction} onOpenChange={() => setAccessAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {accessAction?.type === 'grant' ? 'Grant Access' : 'Revoke Access'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {accessAction?.type === 'grant'
                ? `Restore access for ${accessAction.studentName} to "${accessAction.courseName}"?`
                : `Suspend access for ${accessAction?.studentName} to "${accessAction?.courseName}"? They will not be able to view course content.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (accessAction) {
                  updateAccessMutation.mutate({
                    enrollmentId: accessAction.enrollmentId,
                    status: accessAction.type === 'grant' ? 'active' : 'suspended',
                  });
                }
              }}
            >
              {accessAction?.type === 'grant' ? 'Grant Access' : 'Revoke Access'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Email Dialog */}
      {emailTarget && (
        <SendEmailDialog
          open={!!emailTarget}
          onOpenChange={(open) => !open && setEmailTarget(null)}
          studentEmail={emailTarget.email}
          studentName={emailTarget.name}
          courseName={emailTarget.courseName}
        />
      )}

      {/* Bulk Enroll Dialog */}
      <BulkEnrollDialog
        open={isBulkEnrollOpen}
        onOpenChange={setIsBulkEnrollOpen}
        courses={courses?.map(c => ({ id: c.id, title: c.title, price: Number(c.price) })) || []}
      />

      {/* Payment Management Dialog */}
      {paymentTarget && (
        <PaymentManagementDialog
          open={!!paymentTarget}
          onOpenChange={(open) => !open && setPaymentTarget(null)}
          enrollment={paymentTarget}
        />
      )}
    </Layout>
  );
}
