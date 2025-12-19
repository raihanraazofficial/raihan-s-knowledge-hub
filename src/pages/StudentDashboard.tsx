import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link, Navigate } from 'react-router-dom';
import {
  BookOpen,
  Play,
  Award,
  Clock,
  CheckCircle,
  GraduationCap,
  Star,
  Trophy,
  User,
  Heart,
} from 'lucide-react';
import { BadgeDisplay } from '@/components/gamification/BadgeDisplay';
import { PointsDisplay } from '@/components/gamification/PointsDisplay';
import { Leaderboard } from '@/components/gamification/Leaderboard';
import { StudentProfileEditor } from '@/components/student/StudentProfileEditor';
import { CourseCompletionCertificate } from '@/components/student/CourseCompletionCertificate';
import { useWishlist } from '@/hooks/useWishlist';

interface EnrolledCourse {
  id: string;
  course_id: string;
  progress_percent: number | null;
  status: string | null;
  enrolled_at: string | null;
  completed_at: string | null;
  course: {
    id: string;
    title: string;
    slug: string;
    featured_image: string | null;
    duration_hours: number | null;
  };
  lessons_completed: number;
  total_lessons: number;
}

export default function StudentDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { wishlistItems } = useWishlist();

  const { data: enrollments, isLoading } = useQuery({
    queryKey: ['student-enrollments', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Get enrollments with course details
      const { data: enrollmentData, error: enrollmentError } = await supabase
        .from('enrollments')
        .select(`
          id,
          course_id,
          progress_percent,
          status,
          enrolled_at,
          completed_at,
          courses (
            id,
            title,
            slug,
            featured_image,
            duration_hours
          )
        `)
        .eq('user_id', user.id)
        .order('enrolled_at', { ascending: false });

      if (enrollmentError) throw enrollmentError;

      // Get lesson counts and progress for each course
      const enrichedData = await Promise.all(
        (enrollmentData || []).map(async (enrollment: any) => {
          const { count: totalLessons } = await supabase
            .from('course_lessons')
            .select('*', { count: 'exact', head: true })
            .eq('course_id', enrollment.course_id);

          const { count: completedLessons } = await supabase
            .from('lesson_progress')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('completed', true)
            .in(
              'lesson_id',
              (
                await supabase
                  .from('course_lessons')
                  .select('id')
                  .eq('course_id', enrollment.course_id)
              ).data?.map((l) => l.id) || []
            );

          return {
            ...enrollment,
            course: enrollment.courses,
            lessons_completed: completedLessons || 0,
            total_lessons: totalLessons || 0,
          };
        })
      );

      return enrichedData as EnrolledCourse[];
    },
    enabled: !!user,
  });

  const { data: certificates } = useQuery({
    queryKey: ['student-certificates', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('certificates')
        .select(`
          *,
          courses (title, slug)
        `)
        .eq('user_id', user.id)
        .order('issued_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  if (authLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-48 mb-8" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const activeCourses = enrollments?.filter((e) => e.status === 'active') || [];
  const completedCourses = enrollments?.filter((e) => e.status === 'completed') || [];

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">My Learning Dashboard</h1>
            <p className="text-muted-foreground">Track your progress and continue learning</p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{enrollments?.length || 0}</p>
                    <p className="text-sm text-muted-foreground">Enrolled Courses</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-amber-500/10">
                    <Play className="h-6 w-6 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{activeCourses.length}</p>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-emerald-500/10">
                    <CheckCircle className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedCourses.length}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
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
                    <p className="text-2xl font-bold">{certificates?.length || 0}</p>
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
                My Courses
              </TabsTrigger>
              <TabsTrigger value="certificates" className="gap-2">
                <GraduationCap className="h-4 w-4" />
                Certificates
              </TabsTrigger>
              <TabsTrigger value="achievements" className="gap-2">
                <Star className="h-4 w-4" />
                Achievements
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="gap-2">
                <Trophy className="h-4 w-4" />
                Leaderboard
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-2">
                <User className="h-4 w-4" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="wishlist" className="gap-2">
                <Heart className="h-4 w-4" />
                Wishlist ({wishlistItems?.length || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="courses" className="space-y-8">
              {/* Continue Learning */}
              {activeCourses.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold mb-4">Continue Learning</h2>
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {activeCourses.map((enrollment) => {
                      const progress =
                        enrollment.total_lessons > 0
                          ? Math.round((enrollment.lessons_completed / enrollment.total_lessons) * 100)
                          : 0;

                      return (
                        <Card key={enrollment.id} className="overflow-hidden">
                          <div className="relative">
                            <img
                              src={
                                enrollment.course?.featured_image ||
                                'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400'
                              }
                              alt={enrollment.course?.title}
                              className="w-full h-40 object-cover"
                              loading="lazy"
                            />
                            <Badge className="absolute top-3 right-3 bg-amber-500">
                              {progress}% Complete
                            </Badge>
                          </div>
                          <CardContent className="pt-4">
                            <h3 className="font-semibold mb-2 line-clamp-2">{enrollment.course?.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {enrollment.course?.duration_hours || 0}h
                              </span>
                              <span>
                                {enrollment.lessons_completed}/{enrollment.total_lessons} lessons
                              </span>
                            </div>
                            <Progress value={progress} className="mb-4" />
                            <Button asChild className="w-full">
                              <Link to={`/learn/${enrollment.course?.slug}`}>
                                <Play className="h-4 w-4 mr-2" />
                                Continue
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Completed Courses */}
              {completedCourses.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold mb-4">Completed Courses</h2>
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {completedCourses.map((enrollment) => {
                      const cert = certificates?.find((c: any) => c.course_id === enrollment.course_id);

                      return (
                        <Card key={enrollment.id} className="overflow-hidden">
                          <div className="relative">
                            <img
                              src={
                                enrollment.course?.featured_image ||
                                'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400'
                              }
                              alt={enrollment.course?.title}
                              className="w-full h-40 object-cover"
                              loading="lazy"
                            />
                            <Badge variant="secondary" className="absolute top-3 right-3">
                              <CheckCircle className="h-3.5 w-3.5 mr-1" />
                              Completed
                            </Badge>
                          </div>
                          <CardContent className="pt-4">
                            <h3 className="font-semibold mb-2 line-clamp-2">{enrollment.course?.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {enrollment.course?.duration_hours || 0}h
                              </span>
                              <span>
                                {enrollment.lessons_completed}/{enrollment.total_lessons} lessons
                              </span>
                            </div>

                            <div className="grid gap-2">
                              <Button asChild variant="secondary" className="w-full">
                                <Link to={`/learn/${enrollment.course?.slug}`}>
                                  <Play className="h-4 w-4 mr-2" />
                                  Review
                                </Link>
                              </Button>

                              {cert && (
                                <Button asChild variant="outline" className="w-full">
                                  <Link to={`/certificate/${cert.certificate_number}`}>
                                    <GraduationCap className="h-4 w-4 mr-2" />
                                    View Certificate
                                  </Link>
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {isLoading ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-64" />
                  ))}
                </div>
              ) : enrollments?.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No courses yet</h3>
                    <p className="text-muted-foreground mb-4">Start your learning journey by enrolling in a course</p>
                    <Button asChild>
                      <Link to="/courses">Browse Courses</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : null}
            </TabsContent>

            {/* Certificates Tab */}
            <TabsContent value="certificates" className="space-y-6">
              <h2 className="text-xl font-semibold">My Certificates</h2>
              
              {/* Existing Certificates */}
              {certificates && certificates.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {certificates.map((cert: any) => (
                    <Card key={cert.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="p-3 rounded-full bg-gradient-to-br from-amber-400 to-amber-600">
                            <GraduationCap className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold">{cert.courses?.title}</h3>
                            <p className="text-sm text-muted-foreground mb-2">
                              Certificate #{cert.certificate_number}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Issued: {new Date(cert.issued_at).toLocaleDateString()}
                            </p>
                            <Button asChild variant="link" className="px-0 mt-2">
                              <Link to={`/certificate/${cert.certificate_number}`}>
                                View Certificate
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Course Completion Status for generating certificates */}
              {enrollments && enrollments.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Generate Certificates</h3>
                  <p className="text-sm text-muted-foreground">
                    Complete all lessons and quizzes to earn your certificate
                  </p>
                  <div className="grid gap-4 md:grid-cols-2">
                    {enrollments
                      .filter(e => !certificates?.some((c: any) => c.course_id === e.course_id))
                      .map((enrollment) => (
                        <CourseCompletionCertificate
                          key={enrollment.course_id}
                          courseId={enrollment.course_id}
                          courseTitle={enrollment.course?.title || 'Course'}
                          courseSlug={enrollment.course?.slug || ''}
                        />
                      ))}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!certificates?.length && !enrollments?.length && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <GraduationCap className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No certificates yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Complete a course to earn your first certificate
                    </p>
                    <Button asChild>
                      <Link to="/courses">Browse Courses</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="achievements" className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <BadgeDisplay userId={user.id} showAll />
                </div>
                <div>
                  <PointsDisplay userId={user.id} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="leaderboard">
              <div className="max-w-2xl mx-auto">
                <Leaderboard currentUserId={user.id} limit={20} />
              </div>
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-6">
              <div className="max-w-2xl">
                <StudentProfileEditor />
              </div>
            </TabsContent>

            {/* Wishlist Tab */}
            <TabsContent value="wishlist" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Wishlist</h2>
                <Button asChild variant="outline" size="sm">
                  <Link to="/wishlist">
                    View Full Wishlist
                  </Link>
                </Button>
              </div>
              
              {wishlistItems?.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Your wishlist is empty</h3>
                    <p className="text-muted-foreground mb-4">Save courses you're interested in</p>
                    <Button asChild>
                      <Link to="/courses">Browse Courses</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {wishlistItems?.slice(0, 6).map((item: any) => {
                    const course = item.courses;
                    if (!course) return null;
                    return (
                      <Card key={item.id} className="overflow-hidden">
                        <img
                          src={course.featured_image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400'}
                          alt={course.title}
                          className="w-full h-32 object-cover"
                          loading="lazy"
                        />
                        <CardContent className="pt-4">
                          <Link to={`/courses/${course.slug}`}>
                            <h3 className="font-semibold line-clamp-2 hover:text-primary transition-colors">
                              {course.title}
                            </h3>
                          </Link>
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-lg font-bold text-primary">
                              {course.price === 0 ? 'Free' : `৳${course.price}`}
                            </span>
                            <Button asChild size="sm">
                              <Link to={`/courses/${course.slug}`}>View</Link>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
}
