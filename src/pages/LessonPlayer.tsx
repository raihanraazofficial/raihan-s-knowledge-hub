import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  CheckCircle,
  Circle,
  Clock,
  Award,
  Lock,
  Menu,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  content: string | null;
  duration_minutes: number | null;
  order_index: number | null;
  is_free: boolean | null;
}

export default function LessonPlayer() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const videoRef = useRef<HTMLIFrameElement>(null);

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: ['learn-course', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('slug', slug)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: lessons } = useQuery({
    queryKey: ['course-lessons', course?.id],
    queryFn: async () => {
      if (!course) return [];
      const { data, error } = await supabase
        .from('course_lessons')
        .select('*')
        .eq('course_id', course.id)
        .order('order_index');
      if (error) throw error;
      return data as Lesson[];
    },
    enabled: !!course,
  });

  const { data: enrollment } = useQuery({
    queryKey: ['user-enrollment', course?.id, user?.id],
    queryFn: async () => {
      if (!course || !user) return null;
      const { data, error } = await supabase
        .from('enrollments')
        .select('*')
        .eq('course_id', course.id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!course && !!user,
  });

  const { data: lessonProgress } = useQuery({
    queryKey: ['lesson-progress', user?.id, course?.id],
    queryFn: async () => {
      if (!user || !lessons) return {};
      const { data, error } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', user.id)
        .in('lesson_id', lessons.map((l) => l.id));
      if (error) throw error;
      const progressMap: Record<string, boolean> = {};
      data?.forEach((p) => {
        progressMap[p.lesson_id] = p.completed || false;
      });
      return progressMap;
    },
    enabled: !!user && !!lessons,
  });

  const markCompleteMutation = useMutation({
    mutationFn: async (lessonId: string) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data: existing } = await supabase
        .from('lesson_progress')
        .select('id')
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('lesson_progress')
          .update({ completed: true, completed_at: new Date().toISOString() })
          .eq('id', existing.id);
      } else {
        await supabase.from('lesson_progress').insert({
          user_id: user.id,
          lesson_id: lessonId,
          completed: true,
          completed_at: new Date().toISOString(),
        });
      }
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
      
      // Check if course is completed
      const completedCount = Object.values(lessonProgress || {}).filter(Boolean).length + 1;
      if (lessons && completedCount >= lessons.length) {
        // Generate certificate
        await generateCertificate();
      }
    },
  });

  const generateCertificate = async () => {
    if (!user || !course) return;
    
    // Check if certificate already exists
    const { data: existing } = await supabase
      .from('certificates')
      .select('id')
      .eq('user_id', user.id)
      .eq('course_id', course.id)
      .maybeSingle();

    if (existing) return;

    // Generate certificate number
    const certNumber = `CERT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const { error } = await supabase.from('certificates').insert({
      user_id: user.id,
      course_id: course.id,
      certificate_number: certNumber,
    });

    if (!error) {
      // Update enrollment status
      await supabase
        .from('enrollments')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('course_id', course.id);

      toast({
        title: '🎉 Congratulations!',
        description: 'You have completed the course and earned a certificate!',
      });
    }
  };

  const currentLesson = lessons?.[currentLessonIndex];
  const completedLessons = Object.values(lessonProgress || {}).filter(Boolean).length;
  const progressPercent = lessons?.length ? Math.round((completedLessons / lessons.length) * 100) : 0;

  const canAccessLesson = (lesson: Lesson, index: number) => {
    if (lesson.is_free) return true;
    if (enrollment?.status === 'active' || enrollment?.status === 'completed') return true;
    return false;
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&\s]+)/);
    if (match) {
      return `https://www.youtube.com/embed/${match[1]}?rel=0`;
    }
    return url;
  };

  const getVimeoEmbedUrl = (url: string) => {
    const match = url.match(/vimeo\.com\/(\d+)/);
    if (match) {
      return `https://player.vimeo.com/video/${match[1]}`;
    }
    return url;
  };

  const getEmbedUrl = (url: string) => {
    if (url.includes('youtube') || url.includes('youtu.be')) {
      return getYouTubeEmbedUrl(url);
    }
    if (url.includes('vimeo')) {
      return getVimeoEmbedUrl(url);
    }
    return url;
  };

  if (courseLoading) {
    return (
      <Layout>
        <div className="h-screen flex">
          <Skeleton className="w-80 h-full" />
          <Skeleton className="flex-1 h-full" />
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="container py-12 text-center">
          <h1 className="text-2xl font-bold mb-4">Course not found</h1>
          <Button asChild>
            <Link to="/courses">Browse Courses</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-80' : 'w-0'
        } transition-all duration-300 border-r bg-card overflow-hidden flex-shrink-0`}
      >
        <div className="w-80 h-full flex flex-col">
          <div className="p-4 border-b">
            <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
              ← Back to Dashboard
            </Link>
            <h2 className="font-semibold mt-2 line-clamp-2">{course.title}</h2>
            <div className="mt-3">
              <div className="flex justify-between text-sm mb-1">
                <span>{progressPercent}% complete</span>
                <span>{completedLessons}/{lessons?.length || 0}</span>
              </div>
              <Progress value={progressPercent} />
            </div>
          </div>
          
          <ScrollArea className="flex-1">
            <div className="p-2">
              {lessons?.map((lesson, index) => {
                const isCompleted = lessonProgress?.[lesson.id];
                const isActive = index === currentLessonIndex;
                const canAccess = canAccessLesson(lesson, index);

                return (
                  <button
                    key={lesson.id}
                    onClick={() => canAccess && setCurrentLessonIndex(index)}
                    disabled={!canAccess}
                    className={`w-full text-left p-3 rounded-lg mb-1 flex items-start gap-3 transition-colors ${
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : canAccess
                        ? 'hover:bg-muted'
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="mt-0.5">
                      {!canAccess ? (
                        <Lock className="h-4 w-4" />
                      ) : isCompleted ? (
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-2">{lesson.title}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" />
                        {lesson.duration_minutes || 0} min
                        {lesson.is_free && (
                          <Badge variant="secondary" className="ml-2 text-xs">Free</Badge>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 border-b flex items-center px-4 gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
          <span className="font-medium truncate">{currentLesson?.title}</span>
        </header>

        {/* Video/Content Area */}
        <div className="flex-1 overflow-auto">
          {currentLesson?.video_url ? (
            <div className="aspect-video bg-black">
              <iframe
                ref={videoRef}
                src={getEmbedUrl(currentLesson.video_url)}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="aspect-video bg-muted flex items-center justify-center">
              <div className="text-center">
                <Play className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No video for this lesson</p>
              </div>
            </div>
          )}

          {/* Lesson Content */}
          <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold mb-4">{currentLesson?.title}</h1>
            
            {currentLesson?.description && (
              <p className="text-muted-foreground mb-6">{currentLesson.description}</p>
            )}

            {currentLesson?.content && (
              <Card className="mb-6">
                <CardContent className="pt-6 prose dark:prose-invert max-w-none">
                  <ReactMarkdown>{currentLesson.content}</ReactMarkdown>
                </CardContent>
              </Card>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentLessonIndex(Math.max(0, currentLessonIndex - 1))}
                disabled={currentLessonIndex === 0}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              {!lessonProgress?.[currentLesson?.id || ''] && user && enrollment && (
                <Button
                  onClick={() => currentLesson && markCompleteMutation.mutate(currentLesson.id)}
                  disabled={markCompleteMutation.isPending}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark as Complete
                </Button>
              )}

              {currentLessonIndex === (lessons?.length || 0) - 1 && progressPercent === 100 ? (
                <Button asChild>
                  <Link to="/dashboard">
                    <Award className="h-4 w-4 mr-2" />
                    View Certificate
                  </Link>
                </Button>
              ) : (
                <Button
                  onClick={() =>
                    setCurrentLessonIndex(Math.min((lessons?.length || 1) - 1, currentLessonIndex + 1))
                  }
                  disabled={currentLessonIndex === (lessons?.length || 1) - 1}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
