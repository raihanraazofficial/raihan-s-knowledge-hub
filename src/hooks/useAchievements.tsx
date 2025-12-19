import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Award, Star, TrendingUp, Flame, Trophy } from "lucide-react";

interface AwardResult {
  newBadges: Array<{
    id: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    points_value: number;
  }>;
  pointsEarned: number;
  newLevel: number | null;
  previousLevel: number;
  totalPoints: number;
}

export function useAchievements() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const awardMutation = useMutation({
    mutationFn: async ({ 
      actionType, 
      referenceId 
    }: { 
      actionType: string; 
      referenceId?: string;
    }) => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await supabase.functions.invoke("award-badge", {
        body: {
          action_type: actionType,
          reference_id: referenceId,
        },
      });

      if (response.error) throw response.error;
      return response.data as AwardResult;
    },
    onSuccess: (data) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["user-points"] });
      queryClient.invalidateQueries({ queryKey: ["user-badges"] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["points-history"] });

      // Show notification for new badges
      if (data.newBadges && data.newBadges.length > 0) {
        data.newBadges.forEach((badge, index) => {
          setTimeout(() => {
            toast({
              title: "🏆 New Badge Earned!",
              description: (
                <div className="flex items-center gap-3">
                  <div 
                    className="p-2 rounded-full animate-pulse"
                    style={{ backgroundColor: `${badge.color}20` }}
                  >
                    <Award className="h-5 w-5" style={{ color: badge.color }} />
                  </div>
                  <div>
                    <p className="font-semibold">{badge.name}</p>
                    <p className="text-sm text-muted-foreground">+{badge.points_value} points</p>
                  </div>
                </div>
              ),
              duration: 5000,
            });
          }, index * 1500); // Stagger notifications
        });
      }

      // Show level up notification
      if (data.newLevel) {
        setTimeout(() => {
          toast({
            title: "🎉 Level Up!",
            description: (
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/20 animate-bounce">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">You reached Level {data.newLevel}!</p>
                  <p className="text-sm text-muted-foreground">Total: {data.totalPoints.toLocaleString()} points</p>
                </div>
              </div>
            ),
            duration: 6000,
          });
        }, data.newBadges.length * 1500 + 500);
      }

      // Show points notification if no badges/level up
      if (!data.newBadges?.length && !data.newLevel && data.pointsEarned > 0) {
        toast({
          title: "Points Earned!",
          description: `+${data.pointsEarned} points`,
          duration: 3000,
        });
      }
    },
    onError: (error) => {
      console.error("Achievement error:", error);
    },
  });

  const trackLessonComplete = useCallback((lessonId: string) => {
    awardMutation.mutate({ actionType: "lesson_completed", referenceId: lessonId });
  }, [awardMutation]);

  const trackQuizPassed = useCallback((lessonId: string) => {
    awardMutation.mutate({ actionType: "quiz_passed", referenceId: lessonId });
  }, [awardMutation]);

  const trackCourseComplete = useCallback((courseId: string) => {
    awardMutation.mutate({ actionType: "course_completed", referenceId: courseId });
  }, [awardMutation]);

  const trackLogin = useCallback(() => {
    awardMutation.mutate({ actionType: "login_bonus" });
  }, [awardMutation]);

  return {
    trackLessonComplete,
    trackQuizPassed,
    trackCourseComplete,
    trackLogin,
    isAwarding: awardMutation.isPending,
  };
}
