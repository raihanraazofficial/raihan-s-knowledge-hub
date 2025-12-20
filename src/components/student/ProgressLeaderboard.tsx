import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Trophy, Medal, Award, TrendingUp } from 'lucide-react';

interface LeaderboardEntry {
  userId: string;
  userName: string;
  userAvatar?: string;
  coursesCompleted: number;
  totalCourses: number;
  completionRate: number;
  lessonsCompleted: number;
}

export function ProgressLeaderboard() {
  const { data: leaderboardData, isLoading } = useQuery({
    queryKey: ['progress-leaderboard'],
    queryFn: async () => {
      // Get all enrollments with completion status
      const { data: enrollments, error } = await supabase
        .from('enrollments')
        .select(`
          user_id,
          status,
          course_id
        `)
        .in('status', ['active', 'completed']);

      if (error) throw error;

      // Get user profiles
      const userIds = [...new Set(enrollments?.map(e => e.user_id) || [])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Get lesson progress counts
      const { data: lessonProgress } = await supabase
        .from('lesson_progress')
        .select('user_id, completed')
        .eq('completed', true)
        .in('user_id', userIds);

      const lessonCountMap = new Map<string, number>();
      lessonProgress?.forEach(lp => {
        lessonCountMap.set(lp.user_id, (lessonCountMap.get(lp.user_id) || 0) + 1);
      });

      // Calculate stats per user
      const userStats = new Map<string, { completed: number; total: number }>();
      enrollments?.forEach(e => {
        const current = userStats.get(e.user_id) || { completed: 0, total: 0 };
        current.total += 1;
        if (e.status === 'completed') {
          current.completed += 1;
        }
        userStats.set(e.user_id, current);
      });

      // Build leaderboard entries
      const entries: LeaderboardEntry[] = [];
      userStats.forEach((stats, userId) => {
        const profile = profileMap.get(userId);
        const completionRate = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0;
        
        entries.push({
          userId,
          userName: profile?.full_name || 'Student',
          userAvatar: profile?.avatar_url || undefined,
          coursesCompleted: stats.completed,
          totalCourses: stats.total,
          completionRate,
          lessonsCompleted: lessonCountMap.get(userId) || 0,
        });
      });

      // Sort by completion rate, then by lessons completed
      entries.sort((a, b) => {
        if (b.completionRate !== a.completionRate) {
          return b.completionRate - a.completionRate;
        }
        return b.lessonsCompleted - a.lessonsCompleted;
      });

      return entries.slice(0, 10);
    },
    refetchInterval: 60000, // Refetch every minute
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-5 w-5 text-yellow-400" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="text-sm font-bold text-muted-foreground w-5 text-center">{rank}</span>;
    }
  };

  const getRankBadgeVariant = (rank: number): "default" | "secondary" | "outline" => {
    if (rank === 1) return 'default';
    if (rank <= 3) return 'secondary';
    return 'outline';
  };

  if (isLoading) {
    return (
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Top Learners
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!leaderboardData || leaderboardData.length === 0) {
    return null;
  }

  return (
    <Card className="bg-slate-800/50 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-amber-400" />
          Top Learners
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {leaderboardData.map((entry, index) => (
          <div
            key={entry.userId}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
              index === 0 ? 'bg-gradient-to-r from-yellow-500/20 to-transparent border border-yellow-500/30' :
              index === 1 ? 'bg-gradient-to-r from-gray-400/20 to-transparent border border-gray-400/30' :
              index === 2 ? 'bg-gradient-to-r from-amber-600/20 to-transparent border border-amber-600/30' :
              'bg-slate-700/50 hover:bg-slate-700'
            }`}
          >
            <div className="flex items-center justify-center w-8">
              {getRankIcon(index + 1)}
            </div>
            <Avatar className="h-10 w-10">
              <AvatarImage src={entry.userAvatar} />
              <AvatarFallback className="bg-primary text-primary-foreground">
                {entry.userName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-white truncate">{entry.userName}</span>
                <Badge variant={getRankBadgeVariant(index + 1)} className="text-xs">
                  {entry.coursesCompleted}/{entry.totalCourses} courses
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Progress value={entry.completionRate} className="flex-1 h-2" />
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {entry.completionRate.toFixed(0)}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {entry.lessonsCompleted} lessons completed
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
