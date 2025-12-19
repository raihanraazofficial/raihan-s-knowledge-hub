import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useWishlist } from '@/hooks/useWishlist';
import { useAuth } from '@/hooks/useAuth';
import { Heart, BookOpen, Clock, Star, Trash2, ShoppingCart } from 'lucide-react';
import { Navigate } from 'react-router-dom';

export default function Wishlist() {
  const { user, loading: authLoading } = useAuth();
  const { wishlistItems, isLoading, removeFromWishlist, isPending } = useWishlist();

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

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container">
          <div className="flex items-center gap-3 mb-8">
            <Heart className="h-8 w-8 text-red-500 fill-current" />
            <div>
              <h1 className="text-3xl font-bold">My Wishlist</h1>
              <p className="text-muted-foreground">
                {wishlistItems.length} {wishlistItems.length === 1 ? 'course' : 'courses'} saved
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          ) : wishlistItems.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Your wishlist is empty</h3>
                <p className="text-muted-foreground mb-4">
                  Save courses you're interested in to view them later
                </p>
                <Button asChild>
                  <Link to="/courses">Browse Courses</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {wishlistItems.map((item) => {
                const course = item.courses;
                if (!course) return null;

                return (
                  <Card key={item.id} className="overflow-hidden group">
                    <div className="relative">
                      <img
                        src={
                          course.featured_image ||
                          'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400'
                        }
                        alt={course.title}
                        className="w-full h-40 object-cover transition-transform group-hover:scale-105"
                        loading="lazy"
                      />
                      {course.is_bestseller && (
                        <Badge className="absolute top-3 left-3 bg-amber-500">
                          Bestseller
                        </Badge>
                      )}
                    </div>
                    <CardContent className="pt-4">
                      <Link to={`/courses/${course.slug}`}>
                        <h3 className="font-semibold mb-2 line-clamp-2 hover:text-primary transition-colors">
                          {course.title}
                        </h3>
                      </Link>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {course.duration_hours || 0}h
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {course.rating || 0}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-bold text-primary">
                            {course.price === 0 ? 'Free' : `৳${course.price}`}
                          </span>
                          {course.original_price && course.original_price > course.price && (
                            <span className="text-sm text-muted-foreground line-through">
                              ৳{course.original_price}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button asChild className="flex-1">
                          <Link to={`/courses/${course.slug}`}>
                            <ShoppingCart className="h-4 w-4 mr-2" />
                            View Course
                          </Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => removeFromWishlist(item.course_id)}
                          disabled={isPending}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
