import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, Users } from 'lucide-react';

interface RelatedCoursesProps {
  courseId: string;
}

export function RelatedCourses({ courseId }: RelatedCoursesProps) {
  // Fetch courses that students who enrolled in this course also enrolled in
  const { data: relatedCourses, isLoading } = useQuery({
    queryKey: ['related-courses', courseId],
    queryFn: async () => {
      // First, get user IDs of students enrolled in this course
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('user_id')
        .eq('course_id', courseId)
        .eq('status', 'active')
        .limit(100);

      if (!enrollments || enrollments.length === 0) {
        // If no enrollments, return featured courses instead
        const { data: featuredCourses } = await supabase
          .from('courses')
          .select('id, title, slug, featured_image, price, original_price, rating, students_count')
          .neq('id', courseId)
          .order('students_count', { ascending: false })
          .limit(4);
        return featuredCourses || [];
      }

      const userIds = enrollments.map(e => e.user_id);

      // Get other courses these students are enrolled in
      const { data: otherEnrollments } = await supabase
        .from('enrollments')
        .select('course_id')
        .in('user_id', userIds)
        .neq('course_id', courseId)
        .eq('status', 'active');

      if (!otherEnrollments || otherEnrollments.length === 0) {
        // Fallback to featured courses
        const { data: featuredCourses } = await supabase
          .from('courses')
          .select('id, title, slug, featured_image, price, original_price, rating, students_count')
          .neq('id', courseId)
          .order('students_count', { ascending: false })
          .limit(4);
        return featuredCourses || [];
      }

      // Count enrollments per course and sort by frequency
      const courseCount: Record<string, number> = {};
      otherEnrollments.forEach(e => {
        courseCount[e.course_id] = (courseCount[e.course_id] || 0) + 1;
      });

      const topCourseIds = Object.entries(courseCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([id]) => id);

      if (topCourseIds.length === 0) return [];

      // Fetch course details
      const { data: courses } = await supabase
        .from('courses')
        .select('id, title, slug, featured_image, price, original_price, rating, students_count')
        .in('id', topCourseIds);

      return courses || [];
    },
    enabled: !!courseId,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-foreground">Students Also Enrolled In</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!relatedCourses || relatedCourses.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold text-foreground">Students Also Enrolled In</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {relatedCourses.map((course) => (
          <Link key={course.id} to={`/courses/${course.slug}`}>
            <Card className="overflow-hidden hover:border-primary/50 transition-colors group">
              <CardContent className="p-0 flex">
                <div className="w-24 h-24 flex-shrink-0 bg-muted">
                  {course.featured_image ? (
                    <img
                      src={course.featured_image}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
                  )}
                </div>
                <div className="p-3 flex-1 min-w-0">
                  <h4 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
                    {course.title}
                  </h4>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 text-amber-400">
                      <Star className="h-3 w-3 fill-current" />
                      {course.rating || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {course.students_count || 0}
                    </span>
                  </div>
                  <div className="mt-1">
                    {course.price === 0 ? (
                      <Badge variant="secondary" className="text-xs">Free</Badge>
                    ) : (
                      <span className="text-sm font-semibold text-primary">
                        ৳{course.price}
                        {course.original_price && course.original_price > course.price && (
                          <span className="text-xs text-muted-foreground line-through ml-1">
                            ৳{course.original_price}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
