import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Award, BookOpen, GraduationCap, Trophy, Medal, 
  CheckCircle, Brain, Flame, Zap, UserCheck, Footprints, Lock
} from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  award: Award,
  footprints: Footprints,
  "book-open": BookOpen,
  "graduation-cap": GraduationCap,
  trophy: Trophy,
  medal: Medal,
  "check-circle": CheckCircle,
  brain: Brain,
  flame: Flame,
  zap: Zap,
  "user-check": UserCheck,
};

interface BadgeDisplayProps {
  userId: string;
  showAll?: boolean;
}

export function BadgeDisplay({ userId, showAll = false }: BadgeDisplayProps) {
  const { data: allBadges, isLoading: badgesLoading } = useQuery({
    queryKey: ["badges"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("badges")
        .select("*")
        .eq("is_active", true)
        .order("points_value", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: userBadges, isLoading: userBadgesLoading } = useQuery({
    queryKey: ["user-badges", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_badges")
        .select("badge_id, earned_at")
        .eq("user_id", userId);
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });

  if (badgesLoading || userBadgesLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5 text-primary" />
            Badges
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const earnedBadgeIds = new Set(userBadges?.map((ub) => ub.badge_id) || []);
  const displayBadges = showAll
    ? allBadges
    : allBadges?.filter((b) => earnedBadgeIds.has(b.id));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="h-5 w-5 text-primary" />
          Badges
          <Badge variant="secondary" className="ml-2">
            {earnedBadgeIds.size}/{allBadges?.length || 0}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {displayBadges && displayBadges.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {displayBadges.map((badge) => {
              const IconComponent = iconMap[badge.icon] || Award;
              const isEarned = earnedBadgeIds.has(badge.id);
              const earnedDate = userBadges?.find((ub) => ub.badge_id === badge.id)?.earned_at;

              return (
                <div
                  key={badge.id}
                  className={`relative flex flex-col items-center p-4 rounded-lg border transition-all ${
                    isEarned
                      ? "bg-card hover:shadow-md"
                      : "bg-muted/30 opacity-60"
                  }`}
                >
                  <div
                    className="p-3 rounded-full mb-2"
                    style={{
                      backgroundColor: isEarned ? `${badge.color}20` : "hsl(var(--muted))",
                    }}
                  >
                    {isEarned ? (
                      <IconComponent
                        className="h-8 w-8"
                        style={{ color: badge.color }}
                      />
                    ) : (
                      <Lock className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-sm font-medium text-center">{badge.name}</p>
                  <p className="text-xs text-muted-foreground text-center mt-1">
                    {badge.description}
                  </p>
                  <Badge variant="outline" className="mt-2 text-xs">
                    +{badge.points_value} pts
                  </Badge>
                  {isEarned && earnedDate && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(earnedDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No badges earned yet</p>
            <p className="text-sm">Complete lessons and courses to earn badges!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
