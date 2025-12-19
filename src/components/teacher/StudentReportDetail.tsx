import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  BookOpen, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Calendar,
  Award,
  Target,
  User
} from 'lucide-react';
import { format } from 'date-fns';

interface StudentReportDetailProps {
  studentId: string;
  courseId: string;
}

export function StudentReportDetail({ studentId, courseId }: StudentReportDetailProps) {
  // Fetch student profile
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['student-profile-detail', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', studentId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch enrollment details
  const { data: enrollment } = useQuery({
    queryKey: ['student-enrollment-detail', studentId, courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select('*')
        .eq('user_id', studentId)
        .eq('course_id', courseId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch course lessons
  const { data: lessons = [], isLoading: lessonsLoading } = useQuery({
    queryKey: ['course-lessons-detail', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('course_lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Fetch lesson progress
  const { data: lessonProgress = [] } = useQuery({
    queryKey: ['student-lesson-progress-detail', studentId, courseId],
    queryFn: async () => {
      const lessonIds = lessons.map(l => l.id);
      const { data, error } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', studentId)
        .in('lesson_id', lessonIds);
      if (error) throw error;
      return data;
    },
    enabled: lessons.length > 0,
  });

  // Fetch quiz attempts
  const { data: quizAttempts = [] } = useQuery({
    queryKey: ['student-quiz-attempts-detail', studentId, courseId],
    queryFn: async () => {
      const lessonIds = lessons.map(l => l.id);
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('user_id', studentId)
        .in('lesson_id', lessonIds)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: lessons.length > 0,
  });

  // Fetch certificate
  const { data: certificate } = useQuery({
    queryKey: ['student-certificate-detail', studentId, courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificates')
        .select('*')
        .eq('user_id', studentId)
        .eq('course_id', courseId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (profileLoading || lessonsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const actualLessons = lessons.filter(l => l.lesson_type !== 'section');
  const completedLessons = lessonProgress.filter(p => p.completed).length;
  const progressPercent = actualLessons.length > 0 
    ? Math.round((completedLessons / actualLessons.length) * 100) 
    : 0;

  const quizLessons = lessons.filter(l => l.lesson_type === 'quiz');
  const avgQuizScore = quizAttempts.length > 0
    ? Math.round(quizAttempts.reduce((sum, a) => sum + (a.score / a.total_questions * 100), 0) / quizAttempts.length)
    : 0;

  const totalWatchTime = lessonProgress.reduce((sum, p) => sum + (p.watched_seconds || 0), 0);
  const watchTimeHours = Math.floor(totalWatchTime / 3600);
  const watchTimeMinutes = Math.floor((totalWatchTime % 3600) / 60);

  return (
    <div className="space-y-6">
      {/* Student Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>{profile?.full_name || 'Student'}</CardTitle>
                <CardDescription>{profile?.email}</CardDescription>
              </div>
            </div>
            {certificate && (
              <Badge className="bg-emerald-600">
                <Award className="h-3 w-3 mr-1" />
                Certified
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-primary">{progressPercent}%</div>
              <div className="text-sm text-muted-foreground">Progress</div>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {completedLessons}/{actualLessons.length}
              </div>
              <div className="text-sm text-muted-foreground">Lessons</div>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-primary">{avgQuizScore}%</div>
              <div className="text-sm text-muted-foreground">Avg Quiz Score</div>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {watchTimeHours}h {watchTimeMinutes}m
              </div>
              <div className="text-sm text-muted-foreground">Watch Time</div>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Course Progress</span>
              <span>{progressPercent}%</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Enrollment Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Enrollment Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">Enrolled</div>
              <div className="font-medium">
                {enrollment?.enrolled_at 
                  ? format(new Date(enrollment.enrolled_at), 'MMM d, yyyy')
                  : 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Status</div>
              <Badge variant={enrollment?.status === 'active' ? 'default' : 'secondary'}>
                {enrollment?.status || 'Unknown'}
              </Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Payment</div>
              <Badge variant={enrollment?.payment_status === 'paid' ? 'default' : 'secondary'}>
                {enrollment?.payment_status || 'Unknown'}
              </Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Amount Paid</div>
              <div className="font-medium">৳{enrollment?.amount_paid || 0}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lesson Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Lesson Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lesson</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Watch Time</TableHead>
                  <TableHead>Completed At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {actualLessons.map((lesson) => {
                  const progress = lessonProgress.find(p => p.lesson_id === lesson.id);
                  const watchedMins = Math.floor((progress?.watched_seconds || 0) / 60);
                  
                  return (
                    <TableRow key={lesson.id}>
                      <TableCell className="font-medium">{lesson.title}</TableCell>
                      <TableCell>
                        {progress?.completed ? (
                          <Badge className="bg-emerald-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Completed
                          </Badge>
                        ) : progress ? (
                          <Badge variant="secondary">
                            <Clock className="h-3 w-3 mr-1" />
                            In Progress
                          </Badge>
                        ) : (
                          <Badge variant="outline">Not Started</Badge>
                        )}
                      </TableCell>
                      <TableCell>{watchedMins} min</TableCell>
                      <TableCell>
                        {progress?.completed_at 
                          ? format(new Date(progress.completed_at), 'MMM d, yyyy HH:mm')
                          : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Quiz Performance */}
      {quizLessons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5" />
              Quiz Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[250px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quiz</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Best Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Attempt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quizLessons.map((quiz) => {
                    const attempts = quizAttempts.filter(a => a.lesson_id === quiz.id);
                    const bestAttempt = attempts.reduce((best, a) => 
                      a.score > (best?.score || 0) ? a : best, 
                      null as typeof attempts[0] | null
                    );
                    const hasPassed = attempts.some(a => a.passed);
                    
                    return (
                      <TableRow key={quiz.id}>
                        <TableCell className="font-medium">{quiz.title}</TableCell>
                        <TableCell>{attempts.length}</TableCell>
                        <TableCell>
                          {bestAttempt 
                            ? `${bestAttempt.score}/${bestAttempt.total_questions} (${Math.round(bestAttempt.score / bestAttempt.total_questions * 100)}%)`
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {hasPassed ? (
                            <Badge className="bg-emerald-600">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Passed
                            </Badge>
                          ) : attempts.length > 0 ? (
                            <Badge variant="destructive">
                              <XCircle className="h-3 w-3 mr-1" />
                              Failed
                            </Badge>
                          ) : (
                            <Badge variant="outline">Not Attempted</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {attempts[0]?.created_at 
                            ? format(new Date(attempts[0].created_at), 'MMM d, yyyy HH:mm')
                            : '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
