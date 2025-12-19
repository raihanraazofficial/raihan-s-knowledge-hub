import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Award, CheckCircle, Clock, Play, Loader2, Download, Share2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

interface CourseCompletionCertificateProps {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
}

export function CourseCompletionCertificate({ 
  courseId, 
  courseTitle, 
  courseSlug 
}: CourseCompletionCertificateProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get course completion data
  const { data: completionData, isLoading } = useQuery({
    queryKey: ['course-completion', courseId, user?.id],
    queryFn: async () => {
      if (!user) return null;

      // Get total lessons
      const { data: lessons, error: lessonsError } = await supabase
        .from('course_lessons')
        .select('id')
        .eq('course_id', courseId);
      
      if (lessonsError) throw lessonsError;

      const lessonIds = lessons?.map(l => l.id) || [];

      // Get completed lessons
      const { data: progress, error: progressError } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', user.id)
        .eq('completed', true)
        .in('lesson_id', lessonIds);
      
      if (progressError) throw progressError;

      // Get quiz questions for lessons
      const { data: quizQuestions } = await supabase
        .from('quiz_questions')
        .select('lesson_id')
        .in('lesson_id', lessonIds);

      const lessonsWithQuizzes = [...new Set(quizQuestions?.map(q => q.lesson_id) || [])];

      // Get quiz attempts
      const { data: quizAttempts } = await supabase
        .from('quiz_attempts')
        .select('lesson_id, passed')
        .eq('user_id', user.id)
        .eq('passed', true)
        .in('lesson_id', lessonsWithQuizzes);

      const passedQuizLessons = [...new Set(quizAttempts?.map(a => a.lesson_id) || [])];

      // Check if certificate exists
      const { data: certificate } = await supabase
        .from('certificates')
        .select('*')
        .eq('user_id', user.id)
        .eq('course_id', courseId)
        .single();

      return {
        totalLessons: lessons?.length || 0,
        completedLessons: progress?.length || 0,
        totalQuizzes: lessonsWithQuizzes.length,
        passedQuizzes: passedQuizLessons.length,
        certificate,
      };
    },
    enabled: !!user && !!courseId,
  });

  const generateCertificateMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase.functions.invoke('generate-certificate', {
        body: { userId: user.id, courseId },
      });
      
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-completion', courseId] });
      queryClient.invalidateQueries({ queryKey: ['student-certificates'] });
      toast({ 
        title: '🎉 Certificate Generated!', 
        description: 'Congratulations on completing the course!' 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Cannot generate certificate', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  if (isLoading || !completionData) {
    return null;
  }

  const { totalLessons, completedLessons, totalQuizzes, passedQuizzes, certificate } = completionData;
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const allLessonsCompleted = completedLessons >= totalLessons;
  const allQuizzesPassed = passedQuizzes >= totalQuizzes;
  const canGenerateCertificate = allLessonsCompleted && allQuizzesPassed && !certificate;

  // If certificate exists, show it
  if (certificate) {
    return (
      <Card className="border-amber-200 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Award className="h-5 w-5" />
            Course Certificate
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{courseTitle}</p>
              <p className="text-sm text-muted-foreground">
                Certificate #{certificate.certificate_number}
              </p>
              <p className="text-xs text-muted-foreground">
                Issued: {new Date(certificate.issued_at).toLocaleDateString()}
              </p>
            </div>
            <Badge className="bg-amber-500">Certified</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/certificate/${certificate.certificate_number}`}>
                <ExternalLink className="h-4 w-4 mr-2" />
                View Certificate
              </Link>
            </Button>
            {certificate.pdf_url && (
              <Button variant="outline" size="sm" asChild>
                <a href={certificate.pdf_url} target="_blank" rel="noopener noreferrer">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show progress if not complete
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="h-5 w-5" />
          Course Certificate
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>Overall Progress</span>
            <span className="font-medium">{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        <div className="grid gap-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
            <div className="flex items-center gap-2">
              {allLessonsCompleted ? (
                <CheckCircle className="h-5 w-5 text-emerald-500" />
              ) : (
                <Clock className="h-5 w-5 text-muted-foreground" />
              )}
              <span className="text-sm">Complete all lessons</span>
            </div>
            <span className="text-sm font-medium">
              {completedLessons}/{totalLessons}
            </span>
          </div>

          {totalQuizzes > 0 && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <div className="flex items-center gap-2">
                {allQuizzesPassed ? (
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                ) : (
                  <Clock className="h-5 w-5 text-muted-foreground" />
                )}
                <span className="text-sm">Pass all quizzes</span>
              </div>
              <span className="text-sm font-medium">
                {passedQuizzes}/{totalQuizzes}
              </span>
            </div>
          )}
        </div>

        {canGenerateCertificate ? (
          <Button 
            className="w-full" 
            onClick={() => generateCertificateMutation.mutate()}
            disabled={generateCertificateMutation.isPending}
          >
            {generateCertificateMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Award className="h-4 w-4 mr-2" />
                Generate Your Certificate
              </>
            )}
          </Button>
        ) : (
          <div className="text-center p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              Complete all requirements above to earn your certificate
            </p>
            <Button variant="outline" size="sm" className="mt-3" asChild>
              <Link to={`/learn/${courseSlug}`}>
                <Play className="h-4 w-4 mr-2" />
                Continue Learning
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
