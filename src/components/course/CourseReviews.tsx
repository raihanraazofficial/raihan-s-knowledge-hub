import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { Star, Send } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface CourseReviewsProps {
  courseId: string;
  isEnrolled: boolean;
  isCompleted: boolean;
}

interface Review {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  user_id: string;
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

export function CourseReviews({ courseId, isEnrolled, isCompleted }: CourseReviewsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState('');

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['course-reviews', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('course_reviews')
        .select('id, rating, review_text, created_at, user_id')
        .eq('course_id', courseId)
        .eq('is_approved', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      
      // Fetch public profiles (excludes email for privacy)
      const userIds = [...new Set(data.map(r => r.user_id))];
      const { data: profiles } = await supabase
        .from('public_profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);
      
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      return data.map(r => ({
        ...r,
        profiles: profileMap.get(r.user_id) || null
      })) as Review[];
    },
  });

  const { data: userReview } = useQuery({
    queryKey: ['user-course-review', courseId, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('course_reviews')
        .select('*')
        .eq('course_id', courseId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const submitReviewMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not logged in');
      const { error } = await supabase.from('course_reviews').upsert({
        course_id: courseId,
        user_id: user.id,
        rating,
        review_text: reviewText || null,
        is_approved: true, // Auto-approve for now
      }, { onConflict: 'user_id,course_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-reviews', courseId] });
      queryClient.invalidateQueries({ queryKey: ['user-course-review', courseId, user?.id] });
      toast({ title: 'Review submitted!' });
      setRating(0);
      setReviewText('');
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const averageRating = reviews?.length 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : '0';

  const renderStars = (value: number, interactive = false) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 cursor-pointer transition-colors ${
              star <= (interactive ? (hoverRating || rating) : value)
                ? 'fill-amber-400 text-amber-400'
                : 'text-muted-foreground'
            }`}
            onClick={interactive ? () => setRating(star) : undefined}
            onMouseEnter={interactive ? () => setHoverRating(star) : undefined}
            onMouseLeave={interactive ? () => setHoverRating(0) : undefined}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Rating Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-4">
            <span>Student Reviews</span>
            <div className="flex items-center gap-2">
              <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
              <span className="text-2xl font-bold">{averageRating}</span>
              <span className="text-muted-foreground">({reviews?.length || 0} reviews)</span>
            </div>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Submit Review Form - Show for enrolled students who haven't reviewed */}
      {isEnrolled && !userReview && (
        <Card>
          <CardHeader>
            <CardTitle>Write a Review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Your rating *</p>
              {renderStars(rating, true)}
            </div>
            <Textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share your experience with this course..."
              rows={4}
            />
            <Button
              onClick={() => submitReviewMutation.mutate()}
              disabled={rating === 0 || submitReviewMutation.isPending}
            >
              <Send className="h-4 w-4 mr-2" />
              Submit Review
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Message for non-enrolled users */}
      {!isEnrolled && !user && (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            Please log in and enroll in this course to leave a review.
          </CardContent>
        </Card>
      )}

      {!isEnrolled && user && (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground">
            Enroll in this course to leave a review.
          </CardContent>
        </Card>
      )}

      {userReview && (
        <Card className="border-primary/50">
          <CardHeader>
            <CardTitle className="text-sm text-primary">Your Review</CardTitle>
          </CardHeader>
          <CardContent>
            {renderStars(userReview.rating)}
            {userReview.review_text && (
              <p className="mt-2 text-muted-foreground">{userReview.review_text}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <div className="flex gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : reviews?.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No reviews yet. Be the first to review this course!
            </CardContent>
          </Card>
        ) : (
          reviews?.map((review) => (
            <Card key={review.id}>
              <CardContent className="pt-6">
                <div className="flex gap-4">
                  <Avatar>
                    <AvatarImage src={review.profiles?.avatar_url || undefined} />
                    <AvatarFallback>
                      {review.profiles?.full_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{review.profiles?.full_name || 'Anonymous'}</p>
                      <span className="text-sm text-muted-foreground">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="mt-1">{renderStars(review.rating)}</div>
                    {review.review_text && (
                      <p className="mt-2 text-muted-foreground">{review.review_text}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
