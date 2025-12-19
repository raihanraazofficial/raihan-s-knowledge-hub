import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, Flame, TrendingUp } from "lucide-react";

interface PointsDisplayProps {
  userId: string;
}

const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000];

function getLevelInfo(points: number) {
  let level = 1;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (points >= LEVEL_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  const currentThreshold = LEVEL_THRESHOLDS[level - 1] || 0;
  const nextThreshold = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[level - 1] * 2;
  const progress = ((points - currentThreshold) / (nextThreshold - currentThreshold)) * 100;
  const pointsToNext = nextThreshold - points;

  return { level, progress, pointsToNext, nextThreshold };
}

export function PointsDisplay({ userId }: PointsDisplayProps) {
  const { data: userPoints, isLoading } = useQuery({
    queryKey: ["user-points", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_points")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });

  const { data: recentPoints } = useQuery({
    queryKey: ["points-history", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("points_history")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  const points = userPoints?.total_points || 0;
  const streak = userPoints?.streak_days || 0;
  const { level, progress, pointsToNext } = getLevelInfo(points);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5 text-primary" />
          Your Progress
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Level and Points */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border-2 border-primary">
              <span className="text-2xl font-bold text-primary">{level}</span>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Level</p>
              <p className="text-2xl font-bold">{points.toLocaleString()} pts</p>
            </div>
          </div>
          {streak > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-orange-500/10 rounded-lg">
              <Flame className="h-5 w-5 text-orange-500" />
              <span className="font-semibold text-orange-500">{streak} day streak</span>
            </div>
          )}
        </div>

        {/* Progress to next level */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress to Level {level + 1}</span>
            <span className="font-medium">{pointsToNext} pts to go</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Recent Activity */}
        {recentPoints && recentPoints.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Recent Activity
            </p>
            <div className="space-y-2">
              {recentPoints.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm py-2 border-b border-border/50 last:border-0"
                >
                  <span className="text-muted-foreground">{item.description || item.action_type}</span>
                  <Badge variant="secondary" className="text-xs">
                    +{item.points}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
