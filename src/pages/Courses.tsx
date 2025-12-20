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
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function Courses() {
  const { addItem, isInCart } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: courses = [], isLoading } = useQuery({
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

  // Realtime subscription for courses table updates (triggered by enrollments/reviews)
  useEffect(() => {
    const coursesChannel = supabase
      .channel('courses-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'courses'
        },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['all-courses'] });
          // Show toast for new enrollment
          if (payload.new && payload.old) {
            const newCount = (payload.new as any).students_count || 0;
            const oldCount = (payload.old as any).students_count || 0;
            if (newCount > oldCount) {
              toast({
                title: '🎉 New student enrolled!',
                description: `${(payload.new as any).title} now has ${newCount} students`,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(coursesChannel);
    };
  }, [queryClient, toast]);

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
      <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="container">
          <AnimatedSection animation="fade-up" className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 font-serif">
              Courses
            </h1>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto">
              Master power systems, AI/ML, and engineering with expert-led courses
            </p>
          </AnimatedSection>

          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-slate-400 text-lg">No courses available yet. Check back soon!</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {courses.map((course, index) => {
                const discountPercent = getDiscountPercent(course.original_price, course.price);
                
                return (
                  <AnimatedSection key={course.id} animation="fade-up" delay={index * 100}>
                    <Card className="bg-slate-800/50 border-slate-700 overflow-hidden hover:border-amber-500/50 transition-all duration-300 h-full flex flex-col">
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
                          <h3 className="text-xl font-semibold text-white line-clamp-2 hover:text-amber-400 transition-colors">{course.title}</h3>
                        </CardHeader>
                      </Link>
                      <CardContent className="flex-1">
                        <p className="text-slate-400 text-sm line-clamp-2 mb-4">{course.description}</p>
                        <div className="flex items-center gap-4 text-sm text-slate-400">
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
                      </CardContent>
                      <CardFooter className="pt-4 border-t border-slate-700">
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-amber-400">
                              {course.price === 0 ? 'Free' : `৳${course.price}`}
                            </span>
                            {course.original_price && course.original_price > course.price && (
                              <span className="text-sm text-slate-500 line-through">৳{course.original_price}</span>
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
