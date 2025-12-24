import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { Star, Users, Clock, Award, Loader2, ShoppingCart, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatedSection } from '@/hooks/useScrollAnimation';
import { CourseShare } from '@/components/course/CourseShare';
import { WishlistButton } from '@/components/course/WishlistButton';
import { useCart } from '@/hooks/useCart';
import { useEffect, useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import confetti from 'canvas-confetti';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import SEOHead from '@/components/SEOHead';

export default function Courses() {
  const { addItem, isInCart } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [recentEnrollees, setRecentEnrollees] = useState<{[courseId: string]: {name: string, avatar?: string}[]}>({});
  
  const { data: courses = [], isLoading, refetch } = useQuery({
    queryKey: ['all-courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fire confetti animation
  const fireConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6']
    });
  };

  // Realtime subscription for courses table updates (triggered by enrollments/reviews)
  useEffect(() => {
    const coursesChannel = supabase
      .channel('courses-realtime-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'courses'
        },
        async (payload) => {
          // Immediately refetch courses data
          await refetch();
          
          // Show toast and confetti for new enrollment
          if (payload.new && payload.old) {
            const newCount = (payload.new as any).students_count || 0;
            const oldCount = (payload.old as any).students_count || 0;
            const courseTitle = (payload.new as any).title;
            const courseId = (payload.new as any).id;
            
            if (newCount > oldCount) {
              fireConfetti();
              toast({
                title: '🎉 New student enrolled!',
                description: `${courseTitle} now has ${newCount} students`,
              });
              
              // Fetch recent enrollee info
              const { data: enrolleeData } = await supabase
                .from('enrollments')
                .select('user_id')
                .eq('course_id', courseId)
                .eq('status', 'active')
                .order('enrolled_at', { ascending: false })
                .limit(3);
              
              if (enrolleeData && enrolleeData.length > 0) {
                const userIds = enrolleeData.map(e => e.user_id);
                const { data: profiles } = await supabase
                  .from('profiles')
                  .select('id, full_name, avatar_url')
                  .in('id', userIds);
                
                if (profiles) {
                  setRecentEnrollees(prev => ({
                    ...prev,
                    [courseId]: profiles.map(p => ({
                      name: p.full_name || 'Student',
                      avatar: p.avatar_url || undefined
                    }))
                  }));
                }
              }
            }
            
            // Rating update
            const newRating = (payload.new as any).rating;
            const oldRating = (payload.old as any).rating;
            if (newRating !== oldRating) {
              toast({
                title: '⭐ New review!',
                description: `${courseTitle} rating updated to ${newRating}`,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(coursesChannel);
    };
  }, [queryClient, toast, refetch]);

  const handleAddToCart = (course: typeof courses[0]) => {
    addItem({
      id: course.id,
      title: course.title,
      price: course.price,
      originalPrice: course.original_price || undefined,
      image: course.featured_image || undefined,
      type: 'course',
      slug: course.slug,
    });
  };

  // Calculate discount percentage
  const getDiscountPercent = (originalPrice: number | null, price: number) => {
    if (!originalPrice || originalPrice <= price) return 0;
    return Math.round(((originalPrice - price) / originalPrice) * 100);
  };

  return (
    <Layout>
      <SEOHead 
        title="Courses"
        description="Master power systems, AI/ML, and engineering with expert-led courses by Raihan Raaz. Learn DigSILENT PowerFACTORY, ETAP, PSCAD, and more."
        url="/courses"
        keywords={['Courses', 'Power Systems', 'AI ML', 'DigSILENT PowerFACTORY', 'Online Learning', 'Raihan Raaz']}
      />
      <section className="py-20 bg-background">
        <div className="container">
          <AnimatedSection animation="fade-up" className="text-center mb-12">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 font-serif">
              Courses
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Master power systems, AI/ML, and engineering with expert-led courses
            </p>
          </AnimatedSection>

          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted-foreground text-lg">No courses available yet. Check back soon!</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.map((course, index) => {
                const discountPercent = getDiscountPercent(course.original_price, course.price);
                
                return (
                  <AnimatedSection key={course.id} animation="fade-up" delay={index * 100}>
                    <Card className="bg-card border-border overflow-hidden hover:border-amber-500/50 transition-all duration-300 h-full flex flex-col">
                      <Link to={`/courses/${course.slug}`} className="block">
                        <div className="relative">
                          <img
                            src={course.featured_image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=400&fit=crop'}
                            alt={course.title}
                            className="w-full h-48 object-cover"
                          />
                          <div className="absolute top-4 left-4 flex gap-2">
                            {course.is_bestseller && (
                              <Badge className="bg-amber-500 text-slate-900">
                                <Award className="h-3 w-3 mr-1" />
                                Bestseller
                              </Badge>
                            )}
                            {discountPercent > 0 && (
                              <Badge className="bg-emerald-500 text-white">
                                {discountPercent}% OFF
                              </Badge>
                            )}
                          </div>
                        </div>
                      </Link>
                      <Link to={`/courses/${course.slug}`} className="block">
                        <CardHeader className="pb-2">
                          <h3 className="text-xl font-semibold text-foreground line-clamp-2 hover:text-amber-400 transition-colors">{course.title}</h3>
                        </CardHeader>
                      </Link>
                      <CardContent className="flex-1">
                        <p className="text-muted-foreground text-sm line-clamp-2 mb-4">{course.description}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {course.students_count || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {course.duration_hours || 0}h
                          </span>
                          <span className="flex items-center gap-1 text-amber-400">
                            <Star className="h-4 w-4 fill-current" />
                            {course.rating || 0}
                          </span>
                        </div>
                        {recentEnrollees[course.id] && recentEnrollees[course.id].length > 0 && (
                          <div className="flex items-center gap-2 mt-3">
                            <span className="text-xs text-muted-foreground">Recent:</span>
                            <div className="flex -space-x-2">
                              {recentEnrollees[course.id].slice(0, 3).map((enrollee, idx) => (
                                <Avatar key={idx} className="h-6 w-6 border-2 border-background animate-scale-in">
                                  <AvatarImage src={enrollee.avatar} />
                                  <AvatarFallback className="text-xs bg-amber-500 text-foreground">
                                    {enrollee.name.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                      <CardFooter className="pt-4 border-t border-border">
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-amber-500">
                              {course.price === 0 ? 'Free' : `৳${course.price}`}
                            </span>
                            {course.original_price && course.original_price > course.price && (
                              <span className="text-sm text-muted-foreground line-through">৳{course.original_price}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <WishlistButton courseId={course.id} />
                            <CourseShare courseTitle={course.title} courseSlug={course.slug} />
                            <Button 
                              asChild
                              size="sm"
                              className="bg-amber-500 hover:bg-amber-600 text-slate-900"
                            >
                              <Link to={`/checkout/course/${course.id}`}>
                                Enroll
                              </Link>
                            </Button>
                            {isInCart(course.id) ? (
                              <Button 
                                onClick={() => navigate('/cart-checkout')}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Cart
                              </Button>
                            ) : (
                              <Button 
                                onClick={() => handleAddToCart(course)}
                                size="icon"
                                className="bg-amber-500 hover:bg-amber-600 text-slate-900"
                              >
                                <ShoppingCart className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardFooter>
                    </Card>
                  </AnimatedSection>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
