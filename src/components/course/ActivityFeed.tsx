import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Users, Star, Clock, Sparkles } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ActivityItem {
  id: string;
  type: 'enrollment' | 'review';
  userName: string;
  userAvatar?: string;
  courseName: string;
  courseSlug: string;
  rating?: number;
  timestamp: string;
}

export function ActivityFeed() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  // Fetch recent enrollments
  const { data: recentEnrollments } = useQuery({
    queryKey: ['recent-enrollments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          id,
          enrolled_at,
          user_id,
          course_id,
          courses (title, slug)
        `)
        .eq('status', 'active')
        .order('enrolled_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Fetch profiles separately
      const userIds = data?.map(e => e.user_id) || [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data?.map(e => ({
        id: e.id,
        type: 'enrollment' as const,
        userName: profileMap.get(e.user_id)?.full_name || 'Student',
        userAvatar: profileMap.get(e.user_id)?.avatar_url || undefined,
        courseName: (e.courses as any)?.title || 'Course',
        courseSlug: (e.courses as any)?.slug || '',
        timestamp: e.enrolled_at || new Date().toISOString(),
      })) || [];
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch recent reviews
  const { data: recentReviews } = useQuery({
    queryKey: ['recent-reviews'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('course_reviews')
        .select(`
          id,
          rating,
          created_at,
          user_id,
          course_id,
          courses (title, slug)
        `)
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Fetch profiles separately
      const userIds = data?.map(r => r.user_id) || [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data?.map(r => ({
        id: r.id,
        type: 'review' as const,
        userName: profileMap.get(r.user_id)?.full_name || 'Student',
        userAvatar: profileMap.get(r.user_id)?.avatar_url || undefined,
        courseName: (r.courses as any)?.title || 'Course',
        courseSlug: (r.courses as any)?.slug || '',
        rating: r.rating,
        timestamp: r.created_at || new Date().toISOString(),
      })) || [];
    },
    refetchInterval: 30000,
  });

  // Combine and sort activities
  useEffect(() => {
    const combined = [
      ...(recentEnrollments || []),
      ...(recentReviews || []),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 15);

    setActivities(combined);
  }, [recentEnrollments, recentReviews]);

  // Subscribe to real-time updates
  useEffect(() => {
    const enrollmentChannel = supabase
      .channel('activity-enrollments')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'enrollments',
        },
        async (payload) => {
          const enrollment = payload.new as any;
          if (enrollment.status !== 'active') return;

          // Fetch related data
          const [{ data: profile }, { data: course }] = await Promise.all([
            supabase.from('profiles').select('full_name, avatar_url').eq('id', enrollment.user_id).single(),
            supabase.from('courses').select('title, slug').eq('id', enrollment.course_id).single(),
          ]);

          const newActivity: ActivityItem = {
            id: enrollment.id,
            type: 'enrollment',
            userName: profile?.full_name || 'Student',
            userAvatar: profile?.avatar_url || undefined,
            courseName: course?.title || 'Course',
            courseSlug: course?.slug || '',
            timestamp: enrollment.enrolled_at || new Date().toISOString(),
          };

          setActivities(prev => [newActivity, ...prev].slice(0, 15));
        }
      )
      .subscribe();

    const reviewChannel = supabase
      .channel('activity-reviews')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'course_reviews',
        },
        async (payload) => {
          const review = payload.new as any;

          // Fetch related data
          const [{ data: profile }, { data: course }] = await Promise.all([
            supabase.from('profiles').select('full_name, avatar_url').eq('id', review.user_id).single(),
            supabase.from('courses').select('title, slug').eq('id', review.course_id).single(),
          ]);

          const newActivity: ActivityItem = {
            id: review.id,
            type: 'review',
            userName: profile?.full_name || 'Student',
            userAvatar: profile?.avatar_url || undefined,
            courseName: course?.title || 'Course',
            courseSlug: course?.slug || '',
            rating: review.rating,
            timestamp: review.created_at || new Date().toISOString(),
          };

          setActivities(prev => [newActivity, ...prev].slice(0, 15));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(enrollmentChannel);
      supabase.removeChannel(reviewChannel);
    };
  }, []);

  if (activities.length === 0) return null;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2 text-foreground">
          <Sparkles className="h-5 w-5 text-amber-400" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[300px]">
          <div className="space-y-1 p-4 pt-0">
            {activities.map((activity, index) => (
              <div
                key={`${activity.type}-${activity.id}`}
                className={`flex items-start gap-3 p-3 rounded-lg transition-colors hover:bg-muted/50 ${
                  index === 0 ? 'animate-pulse-once bg-primary/10' : ''
                }`}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={activity.userAvatar} />
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                    {activity.userName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">
                    <span className="font-medium">{activity.userName}</span>
                    {activity.type === 'enrollment' ? (
                      <span className="text-muted-foreground"> enrolled in </span>
                    ) : (
                      <span className="text-muted-foreground"> reviewed </span>
                    )}
                    <span className="font-medium text-primary">{activity.courseName}</span>
                    {activity.type === 'review' && activity.rating && (
                      <span className="inline-flex items-center gap-0.5 ml-1 text-yellow-400">
                        {Array.from({ length: activity.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current" />
                        ))}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                  </p>
                </div>
                <Badge 
                  variant={activity.type === 'enrollment' ? 'default' : 'secondary'}
                  className="text-xs flex-shrink-0"
                >
                  {activity.type === 'enrollment' ? (
                    <><Users className="h-3 w-3 mr-1" />Enrolled</>
                  ) : (
                    <><Star className="h-3 w-3 mr-1" />Review</>
                  )}
                </Badge>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
