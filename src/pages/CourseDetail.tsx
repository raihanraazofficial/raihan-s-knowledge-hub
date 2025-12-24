import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft, Loader2, Star, Users, Clock, Award, PlayCircle,
  CheckCircle, Lock, BookOpen, Download, Eye, HelpCircle, Target, AlertCircle,
  ShoppingCart, Check
} from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { CourseInstructors } from '@/components/course/CourseInstructors';
import { CourseShare } from '@/components/course/CourseShare';
import { CourseReviews } from '@/components/course/CourseReviews';
import { WishlistButton } from '@/components/course/WishlistButton';
import { RelatedCourses } from '@/components/course/RelatedCourses';
import { ActivityFeed } from '@/components/course/ActivityFeed';
import { ProgressLeaderboard } from '@/components/student/ProgressLeaderboard';
import { AIInsights } from '@/components/ai/AIInsights';
import { LessonMaterialsDisplay } from '@/components/lesson/LessonMaterialsDisplay';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import confetti from 'canvas-confetti';
import SEOHead from '@/components/SEOHead';

type LessonMaterial = {
  type: string;
  name: string;
  url: string;
};

export default function CourseDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeLesson, setActiveLesson] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [courseRating, setCourseRating] = useState<number>(0);
  const [countAnimating, setCountAnimating] = useState(false);
  const [ratingAnimating, setRatingAnimating] = useState(false);
  const [recentEnrollees, setRecentEnrollees] = useState<{name: string, avatar?: string}[]>([]);
  const { addItem, isInCart } = useCart();

  // Fire confetti animation
  const fireConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6']
    });
  };

  // Fetch course details
  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: ['course', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Set initial student count and rating from course data
  useEffect(() => {
    if (course) {
      setStudentCount(course.students_count || 0);
      setCourseRating(course.rating || 0);
    }
  }, [course]);

  // Fetch recent enrollees
  useEffect(() => {
    if (!course?.id) return;
    
    const fetchRecentEnrollees = async () => {
      const { data: enrolleeData } = await supabase
        .from('enrollments')
        .select('user_id')
        .eq('course_id', course.id)
        .eq('status', 'active')
        .order('enrolled_at', { ascending: false })
        .limit(5);
      
      if (enrolleeData && enrolleeData.length > 0) {
        const userIds = enrolleeData.map(e => e.user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', userIds);
        
        if (profiles) {
          setRecentEnrollees(profiles.map(p => ({
            name: p.full_name || 'Student',
            avatar: p.avatar_url || undefined
          })));
        }
      }
    };
    
    fetchRecentEnrollees();
  }, [course?.id]);

  // Subscribe to realtime course updates (students_count, rating)
  useEffect(() => {
    if (!course?.id) return;

    const channel = supabase
      .channel(`course-updates-${course.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'courses',
          filter: `id=eq.${course.id}`,
        },
        async (payload) => {
          const newData = payload.new as any;
          const oldData = payload.old as any;
          
          // Update student count with animation and confetti
          if (newData.students_count !== oldData.students_count) {
            if (newData.students_count > oldData.students_count) {
              fireConfetti();
              setCountAnimating(true);
              toast({
                title: '🎉 New student enrolled!',
                description: `This course now has ${newData.students_count} students`,
              });
              setTimeout(() => setCountAnimating(false), 600);
              
              // Fetch updated enrollees
              const { data: enrolleeData } = await supabase
                .from('enrollments')
                .select('user_id')
                .eq('course_id', course.id)
                .eq('status', 'active')
                .order('enrolled_at', { ascending: false })
                .limit(5);
              
              if (enrolleeData && enrolleeData.length > 0) {
                const userIds = enrolleeData.map(e => e.user_id);
                const { data: profiles } = await supabase
                  .from('profiles')
                  .select('id, full_name, avatar_url')
                  .in('id', userIds);
                
                if (profiles) {
                  setRecentEnrollees(profiles.map(p => ({
                    name: p.full_name || 'Student',
                    avatar: p.avatar_url || undefined
                  })));
                }
              }
            }
            setStudentCount(newData.students_count || 0);
          }
          
          // Update rating with animation
          if (newData.rating !== oldData.rating) {
            setRatingAnimating(true);
            toast({
              title: '⭐ New review!',
              description: `Course rating updated to ${newData.rating}`,
            });
            setTimeout(() => setRatingAnimating(false), 600);
            setCourseRating(newData.rating || 0);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [course?.id, toast]);


  // Fetch course lessons
  const { data: lessons = [] } = useQuery({
    queryKey: ['course-lessons', course?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('course_lessons')
        .select('*, materials')
        .eq('course_id', course?.id)
        .order('order_index', { ascending: true });
      if (error) throw error;
      return (data || []).map((l: any) => ({
        ...l,
        materials: Array.isArray(l.materials) ? (l.materials as LessonMaterial[]) : [],
      }));
    },
    enabled: !!course?.id,
  });

  // Check enrollment status
  const { data: enrollment, refetch: refetchEnrollment } = useQuery({
    queryKey: ['enrollment', course?.id, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('enrollments')
        .select('*')
        .eq('course_id', course?.id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!course?.id && !!user,
  });

  // Fetch lesson progress
  const { data: progressData = [] } = useQuery({
    queryKey: ['lesson-progress', user?.id, lessons.map(l => l.id)],
    queryFn: async () => {
      if (!user || lessons.length === 0) return [];
      const { data, error } = await supabase
        .from('lesson_progress')
        .select('*')
        .eq('user_id', user.id)
        .in('lesson_id', lessons.map(l => l.id));
      if (error) throw error;
      return data;
    },
    enabled: !!user && lessons.length > 0,
  });

  // Fetch quiz questions to identify which lessons have quizzes
  const { data: quizData = [] } = useQuery({
    queryKey: ['lesson-quizzes', lessons.map(l => l.id)],
    queryFn: async () => {
      if (lessons.length === 0) return [];
      const { data, error } = await supabase
        .from('quiz_questions')
        .select('lesson_id')
        .in('lesson_id', lessons.map(l => l.id));
      if (error) throw error;
      return data;
    },
    enabled: lessons.length > 0,
  });

  // Create a Set of lesson IDs that have quizzes
  const lessonsWithQuizzes = new Set(quizData.map(q => q.lesson_id));

  const accessExpiry = (enrollment as any)?.access_expires_at
    ? new Date((enrollment as any).access_expires_at)
    : null;
  const isEnrolled =
    !!enrollment &&
    (enrollment.status === 'active' || enrollment.status === 'completed') &&
    (!accessExpiry || accessExpiry >= new Date());
  // Filter out sections to count only actual lessons
  const actualLessons = lessons.filter(l => l.lesson_type !== 'section');
  const completedLessons = progressData.filter(p => p.completed).length;
  const progressPercent = actualLessons.length > 0 ? (completedLessons / actualLessons.length) * 100 : 0;

  // Calculate total course duration from all lessons
  const totalDurationMinutes = actualLessons.reduce((acc, l) => acc + (l.duration_minutes || 0), 0);
  const totalHours = Math.floor(totalDurationMinutes / 60);
  const totalMinutes = totalDurationMinutes % 60;
  const formattedDuration = totalHours > 0 
    ? `${totalHours}h ${totalMinutes}m` 
    : `${totalMinutes} min`;

  // Find preview/intro lesson (first free lesson with video)
  const previewLesson = lessons.find(l => l.is_free && l.video_url && l.lesson_type !== 'section');

  const handleEnroll = async () => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to enroll in this course.',
        variant: 'destructive',
      });
      navigate('/auth');
      return;
    }

    // If course is free or user has already paid, enroll directly
    if (course?.price === 0) {
      setEnrolling(true);
      try {
        const { error } = await supabase.from('enrollments').insert({
          user_id: user.id,
          course_id: course.id,
          status: 'active',
        });
        if (error) throw error;
        toast({
          title: 'Enrolled!',
          description: 'You have successfully enrolled in this course.',
        });
        refetchEnrollment();
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to enroll.',
          variant: 'destructive',
        });
      } finally {
        setEnrolling(false);
      }
    } else {
      // Redirect to checkout
      navigate(`/checkout/course/${course?.id}`);
    }
  };

  const handleLessonClick = (lesson: any) => {
    if (lesson.is_free || isEnrolled) {
      setActiveLesson(lesson.id);
    } else {
      toast({
        title: 'Enroll to access',
        description: 'Please enroll in this course to access this lesson.',
      });
    }
  };

  const markLessonComplete = async (lessonId: string) => {
    if (!user) return;

    try {
      const existing = progressData.find(p => p.lesson_id === lessonId);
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
      toast({
        title: 'Lesson completed!',
        description: 'Your progress has been saved.',
      });
    } catch (error) {
      console.error('Failed to mark lesson complete:', error);
    }
  };

  const activeLessonData = lessons.find(l => l.id === activeLesson);

  if (courseLoading) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="container py-20 text-center">
          <h1 className="text-2xl text-foreground mb-4">Course not found</h1>
          <Button asChild>
            <Link to="/courses">Back to Courses</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead 
        title={course.title}
        description={course.description?.slice(0, 160) || `Enroll in ${course.title} by Raihan Raaz`}
        image={course.featured_image || undefined}
        url={`/courses/${course.slug}`}
        type="course"
        keywords={['Course', 'Online Learning', 'Raihan Raaz', course.title]}
      />
      
      {/* Hero Section */}
      <section className="py-12 bg-background">
        <div className="container">
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground mb-6">
            <Link to="/courses">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Courses
            </Link>
          </Button>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Course Info */}
            <div className="lg:col-span-2">
              <div className="flex flex-wrap gap-2 mb-4">
                {course.is_bestseller && (
                  <Badge className="bg-amber-500 text-slate-900">
                    <Award className="h-3 w-3 mr-1" />
                    Bestseller
                  </Badge>
                )}
                <Badge variant="outline" className="border-border text-muted-foreground">
                  <BookOpen className="h-3 w-3 mr-1" />
                  {actualLessons.length} Lessons
                </Badge>
              </div>

              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-serif">
                {course.title}
              </h1>

              <p className="text-lg text-muted-foreground mb-6">
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  components={{
                    img: ({ node, ...props }) => (
                      <img {...props} className="rounded-lg max-w-full my-4" />
                    ),
                    a: ({ node, ...props }) => (
                      <a {...props} className="text-amber-500 hover:underline" target="_blank" rel="noopener noreferrer" />
                    ),
                    h1: ({ node, ...props }) => <h1 {...props} className="text-2xl font-bold text-foreground mt-6 mb-3" />,
                    h2: ({ node, ...props }) => <h2 {...props} className="text-xl font-bold text-foreground mt-4 mb-2" />,
                    h3: ({ node, ...props }) => <h3 {...props} className="text-lg font-semibold text-foreground mt-3 mb-2" />,
                    p: ({ node, ...props }) => <p {...props} className="text-muted-foreground mb-3" />,
                    ul: ({ node, ...props }) => <ul {...props} className="list-disc list-inside text-muted-foreground mb-3" />,
                    ol: ({ node, ...props }) => <ol {...props} className="list-decimal list-inside text-muted-foreground mb-3" />,
                    li: ({ node, ...props }) => <li {...props} className="mb-1" />,
                    code: ({ node, ...props }) => <code {...props} className="bg-muted px-1 rounded text-amber-500" />,
                    blockquote: ({ node, ...props }) => <blockquote {...props} className="border-l-4 border-amber-500 pl-4 italic text-slate-400 my-3" />,
                  }}
                >
                  {course.description || ''}
                </ReactMarkdown>
              </p>

              <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
                <span className={`flex items-center gap-1 transition-all duration-300 ${countAnimating ? 'text-emerald-400 scale-110' : ''}`}>
                  <Users className={`h-4 w-4 ${countAnimating ? 'animate-pulse' : ''}`} />
                  {studentCount} students
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formattedDuration}
                </span>
                <span className={`flex items-center gap-1 transition-all duration-300 ${ratingAnimating ? 'text-yellow-300 scale-110' : 'text-amber-400'}`}>
                  <Star className={`h-4 w-4 fill-current ${ratingAnimating ? 'animate-pulse' : ''}`} />
                  {courseRating} rating
                </span>
                {lessonsWithQuizzes.size > 0 && (
                  <span className="flex items-center gap-1">
                    <HelpCircle className="h-4 w-4" />
                    {lessonsWithQuizzes.size} quizzes
                  </span>
                )}
              </div>

              {recentEnrollees.length > 0 && (
                <div className="flex items-center gap-3 mt-4">
                  <span className="text-sm text-muted-foreground">Recent students:</span>
                  <div className="flex -space-x-2">
                    {recentEnrollees.slice(0, 5).map((enrollee, idx) => (
                      <Avatar key={idx} className="h-8 w-8 border-2 border-background animate-scale-in">
                        <AvatarImage src={enrollee.avatar} />
                        <AvatarFallback className="text-xs bg-amber-500 text-foreground">
                          {enrollee.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                  </div>
                </div>
              )}

              {isEnrolled && (
                <div className="mt-6 p-5 bg-gradient-to-br from-primary/5 via-card to-primary/10 rounded-xl border border-primary/20 shadow-lg">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Target className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-foreground font-semibold">Your Progress</h4>
                      <p className="text-xs text-muted-foreground">Keep up the great work!</p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-primary">{Math.round(progressPercent)}%</span>
                    </div>
                  </div>
                  <Progress value={progressPercent} className="h-3 mb-3" />
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{completedLessons}</span> of {actualLessons.length} lessons completed
                    </p>
                    {progressPercent === 100 && (
                      <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30">
                        <Award className="h-3 w-3 mr-1" />
                        Completed
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Enrollment Card & Instructors */}
            <div className="lg:col-span-1 space-y-6">
              {/* Sticky Enrollment Card */}
              <div className="sticky top-24 z-10">
                <Card className="bg-card border-border">
                  <CardContent className="p-6">
                    {/* Course Preview / Image */}
                    <div className="relative mb-6">
                      {showPreview && previewLesson?.video_url ? (
                        <div className="aspect-video bg-black rounded-lg overflow-hidden">
                          <iframe
                            src={previewLesson.video_url.replace('watch?v=', 'embed/')}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <>
                          <img
                            src={course.featured_image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=300&fit=crop'}
                            alt={course.title}
                            className="w-full h-40 object-cover rounded-lg"
                          />
                          {previewLesson && !isEnrolled && (
                            <Button 
                              variant="secondary"
                              size="sm"
                              className="absolute bottom-2 right-2 bg-background/80 hover:bg-background"
                              onClick={() => setShowPreview(true)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Preview
                            </Button>
                          )}
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl font-bold text-primary">
                          {course.price === 0 ? 'Free' : `৳${course.price}`}
                        </span>
                        {course.original_price && course.original_price > course.price && (
                          <span className="text-lg text-muted-foreground line-through">৳{course.original_price}</span>
                        )}
                      </div>
                      <CourseShare courseTitle={course.title} courseSlug={course.slug} />
                    </div>

                    {isEnrolled ? (
                      <div className="space-y-3">
                        <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" disabled>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Enrolled
                        </Button>
                        {lessons.length > 0 && (
                          <Button 
                            variant="outline" 
                            className="w-full border-primary text-primary hover:bg-primary/10"
                            onClick={() => navigate(`/learn/${slug}`)}
                          >
                            <PlayCircle className="mr-2 h-4 w-4" />
                            Continue Learning
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <Button 
                          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6 text-lg"
                          onClick={handleEnroll}
                          disabled={enrolling}
                        >
                          {enrolling && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                          {course.price === 0 ? 'Enroll for Free' : 'Enroll Now'}
                        </Button>
                        <div className="flex gap-2">
                          {isInCart(course.id) ? (
                            <Button 
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white" 
                              onClick={() => navigate('/cart-checkout')}
                            >
                              <Check className="mr-2 h-4 w-4" />
                              View Cart
                            </Button>
                          ) : (
                            <Button 
                              variant="outline"
                              className="flex-1 border-primary text-primary hover:bg-primary/10"
                              onClick={() => addItem({
                                id: course.id,
                                title: course.title,
                                price: course.price,
                                originalPrice: course.original_price || undefined,
                                image: course.featured_image || undefined,
                                type: 'course',
                                slug: course.slug,
                              })}
                            >
                              <ShoppingCart className="mr-2 h-4 w-4" />
                              Add to Cart
                            </Button>
                          )}
                          <WishlistButton courseId={course.id} />
                        </div>
                      </div>
                    )}

                    <div className="mt-6 space-y-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                        Full lifetime access
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                        Certificate of completion
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                        Access on mobile and desktop
                      </div>
                    </div>

                    {/* Instructors section inside sticky card */}
                    <CourseInstructors teacherId={course.teacher_id} courseId={course.id} />
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Learning Objectives & Prerequisites */}
      {(((course as any).learning_objectives?.length > 0) || ((course as any).prerequisites?.length > 0)) && (
        <section className="py-12 bg-muted/30">
          <div className="container">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Learning Objectives */}
              {(course as any).learning_objectives?.length > 0 && (
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-foreground flex items-center gap-2">
                      <Target className="h-5 w-5 text-emerald-500" />
                      What You'll Learn
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {(course as any).learning_objectives.map((objective: string, index: number) => (
                        <li key={index} className="flex items-start gap-3 text-muted-foreground">
                          <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                          <span>{objective}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Prerequisites */}
              {(course as any).prerequisites?.length > 0 && (
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-foreground flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-amber-500" />
                      Prerequisites
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {(course as any).prerequisites.map((prereq: string, index: number) => (
                        <li key={index} className="flex items-start gap-3 text-muted-foreground">
                          <BookOpen className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                          <span>{prereq}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Video Player & Lessons */}
      <section className="py-12 bg-background">
        <div className="container">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Video Player */}
            <div className="lg:col-span-2">
              {activeLessonData ? (
                <Card className="bg-card border-border">
                  <CardContent className="p-0">
                    {activeLessonData.video_url ? (
                      <div className="aspect-video bg-black rounded-t-lg overflow-hidden">
                        <iframe
                          src={activeLessonData.video_url.replace('watch?v=', 'embed/')}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="aspect-video bg-muted rounded-t-lg flex items-center justify-center">
                        <p className="text-muted-foreground">No video available for this lesson</p>
                      </div>
                    )}
                    <div className="p-6">
                      <h2 className="text-xl font-semibold text-foreground mb-2">{activeLessonData.title}</h2>
                      <p className="text-muted-foreground mb-4">{activeLessonData.description}</p>
                      {activeLessonData.content && (
                        <div className="prose prose-slate dark:prose-invert max-w-none text-muted-foreground">
                          {activeLessonData.content}
                        </div>
                      )}
                      {Array.isArray((activeLessonData as any).materials) && (activeLessonData as any).materials.length > 0 && (
                        <div className="mt-6">
                          <LessonMaterialsDisplay materials={(activeLessonData as any).materials} />
                        </div>
                      )}
                      {isEnrolled && (
                        <Button 
                          className="mt-6 bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => markLessonComplete(activeLessonData.id)}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Mark as Complete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border">
                  <CardContent className="p-12 text-center">
                    <PlayCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl text-foreground mb-2">Select a lesson to start</h3>
                    <p className="text-muted-foreground">Choose a lesson from the curriculum to begin learning</p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Lesson List */}
            <div className="lg:col-span-1">
              <Card className="bg-card border-border">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-amber-500" />
                    Curriculum
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {lessons.length === 0 ? (
                    <div className="p-6 text-center text-muted-foreground">
                      No lessons available yet
                    </div>
                  ) : (
                    <Accordion type="multiple" className="w-full">
                      {(() => {
                        // Group lessons by sections
                        const sections = lessons.filter(l => l.lesson_type === 'section' && !l.parent_id);
                        const standaloneLessons = lessons.filter(l => l.lesson_type !== 'section' && !l.parent_id);
                        const getSubLessons = (sectionId: string) => lessons.filter(l => l.parent_id === sectionId);
                        
                        let globalIndex = 0;
                        
                        const renderLesson = (lesson: typeof lessons[0], index: number) => {
                          const isCompleted = progressData.some(p => p.lesson_id === lesson.id && p.completed);
                          const canAccess = lesson.is_free || isEnrolled;
                          const isActive = activeLesson === lesson.id;

                          return (
                            <div
                              key={lesson.id}
                              onClick={() => canAccess && handleLessonClick(lesson)}
                              className={`flex items-center justify-between px-6 py-4 border-b border-border/50 last:border-b-0 cursor-pointer transition-colors ${
                                isActive 
                                  ? 'bg-amber-500/10' 
                                  : canAccess 
                                    ? 'hover:bg-muted/50' 
                                    : 'opacity-70'
                              }`}
                            >
                              <div className="flex items-center gap-4 flex-1 min-w-0">
                                {/* Thumbnail placeholder */}
                                <div className="w-12 h-12 rounded bg-muted flex-shrink-0 flex items-center justify-center">
                                  {canAccess ? (
                                    <PlayCircle className="h-5 w-5 text-muted-foreground" />
                                  ) : (
                                    <Lock className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`font-medium truncate ${isActive ? 'text-amber-500' : 'text-foreground'}`}>
                                    Topic {index}. {lesson.title}
                                  </p>
                                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {lesson.duration_minutes || 0} min
                                    </span>
                                    {lessonsWithQuizzes.has(lesson.id) && (
                                      <span className="flex items-center gap-1 text-purple-400">
                                        <HelpCircle className="h-3 w-3" />
                                        Quiz
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 flex-shrink-0">
                                {lesson.is_free && !isEnrolled && (
                                  <Badge variant="secondary" className="text-xs">Free</Badge>
                                )}
                                {isCompleted ? (
                                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                                ) : canAccess ? (
                                  <PlayCircle className="h-5 w-5 text-muted-foreground" />
                                ) : (
                                  <Lock className="h-5 w-5 text-muted-foreground" />
                                )}
                              </div>
                            </div>
                          );
                        };

                        return (
                          <>
                            {/* Render sections with their sub-lessons */}
                            {sections.map((section) => {
                              const subLessons = getSubLessons(section.id);
                              const sectionHasFreeLessons = subLessons.some(l => l.is_free);
                              const sectionTotalDuration = subLessons.reduce((acc, l) => acc + (l.duration_minutes || 0), 0);
                              
                              return (
                                <AccordionItem key={section.id} value={section.id} className="border-border">
                                  <AccordionTrigger className="px-6 py-4 hover:bg-muted/50 text-foreground font-semibold hover:no-underline">
                                    <div className="flex items-center justify-between flex-1 pr-4">
                                      <div className="flex items-center gap-3">
                                        <span className="text-left">{section.title}</span>
                                        {!isEnrolled && !sectionHasFreeLessons && (
                                          <Lock className="h-4 w-4 text-muted-foreground" />
                                        )}
                                      </div>
                                      <div className="flex items-center gap-4 text-sm text-muted-foreground font-normal">
                                        <span>{subLessons.length} lessons</span>
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3.5 w-3.5" />
                                          {sectionTotalDuration} min
                                        </span>
                                      </div>
                                    </div>
                                  </AccordionTrigger>
                                  <AccordionContent className="p-0 bg-muted/30">
                                    {subLessons.map((lesson) => {
                                      globalIndex++;
                                      return renderLesson(lesson, globalIndex);
                                    })}
                                  </AccordionContent>
                                </AccordionItem>
                              );
                            })}
                            
                            {/* Render standalone lessons (no parent) as accordion items */}
                            {standaloneLessons.length > 0 && standaloneLessons.map((lesson) => {
                              globalIndex++;
                              const isCompleted = progressData.some(p => p.lesson_id === lesson.id && p.completed);
                              const canAccess = lesson.is_free || isEnrolled;
                              const isActive = activeLesson === lesson.id;
                              
                              return (
                                <AccordionItem key={lesson.id} value={lesson.id} className="border-border">
                                  <div
                                    onClick={() => canAccess && handleLessonClick(lesson)}
                                    className={`flex items-center justify-between px-6 py-4 cursor-pointer transition-colors ${
                                      isActive 
                                        ? 'bg-amber-500/10' 
                                        : canAccess 
                                          ? 'hover:bg-muted/50' 
                                          : 'opacity-70'
                                    }`}
                                  >
                                    <div>
                                      <p className={`font-medium ${isActive ? 'text-amber-500' : 'text-foreground'}`}>
                                        Topic {globalIndex}. {lesson.title}
                                      </p>
                                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3 w-3" />
                                          {lesson.duration_minutes || 0} min
                                        </span>
                                        {lessonsWithQuizzes.has(lesson.id) && (
                                          <span className="flex items-center gap-1 text-purple-400">
                                            <HelpCircle className="h-3 w-3" />
                                            Quiz
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      {lesson.is_free && !isEnrolled && (
                                        <Badge variant="secondary" className="text-xs">Free</Badge>
                                      )}
                                      {isCompleted ? (
                                        <CheckCircle className="h-5 w-5 text-emerald-500" />
                                      ) : canAccess ? (
                                        <PlayCircle className="h-5 w-5 text-muted-foreground" />
                                      ) : (
                                        <Lock className="h-5 w-5 text-muted-foreground" />
                                      )}
                                    </div>
                                  </div>
                                </AccordionItem>
                              );
                            })}
                          </>
                        );
                      })()}
                    </Accordion>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* AI Insights Section */}
      <section className="py-12 bg-muted/30">
        <div className="container">
          <AIInsights
            type="course"
            title={course.title}
            description={course.description || ''}
            extraContext={`Price: ৳${course.price}, Duration: ${formattedDuration}, Students: ${studentCount}, Rating: ${courseRating}, Lessons: ${actualLessons.length}, Prerequisites: ${course.prerequisites?.join(', ') || 'None'}, Learning Objectives: ${course.learning_objectives?.join(', ') || 'Not specified'}`}
          />
        </div>
      </section>

      {/* Related Courses, Activity Feed & Leaderboard Section */}
      <section className="py-12 bg-background">
        <div className="container">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <RelatedCourses courseId={course.id} />
            </div>
            <div className="space-y-6">
              <ProgressLeaderboard />
              <ActivityFeed />
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section className="py-12 bg-background">
        <div className="container">
          <CourseReviews 
            courseId={course.id} 
            isEnrolled={isEnrolled} 
            isCompleted={!!enrollment?.completed_at}
          />
        </div>
      </section>
    </Layout>
  );
}