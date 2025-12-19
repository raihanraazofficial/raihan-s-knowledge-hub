import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, Award, Crown } from "lucide-react";

interface LeaderboardProps {
  currentUserId?: string;
  limit?: number;
}

export function Leaderboard({ currentUserId, limit = 10 }: LeaderboardProps) {
  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ["leaderboard", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leaderboard")
        .select("*")
        .order("rank", { ascending: true })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-slate-400" />;
      case 3:
        return <Medal className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="w-5 text-center text-sm font-medium text-muted-foreground">{rank}</span>;
    }
  };

  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-500/10 to-yellow-500/5 border-yellow-500/30";
      case 2:
        return "bg-gradient-to-r from-slate-400/10 to-slate-400/5 border-slate-400/30";
      case 3:
        return "bg-gradient-to-r from-amber-600/10 to-amber-600/5 border-amber-600/30";
      default:
        return "bg-card";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        {leaderboard && leaderboard.length > 0 ? (
          <div className="space-y-2">
            {leaderboard.map((user) => {
              const isCurrentUser = user.user_id === currentUserId;
              const rank = Number(user.rank);

              return (
                <div
                  key={user.user_id}
                  className={`flex items-center gap-4 p-3 rounded-lg border transition-all ${getRankStyle(rank)} ${
                    isCurrentUser ? "ring-2 ring-primary" : ""
                  }`}
                >
                  <div className="w-8 flex justify-center">{getRankIcon(rank)}</div>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.avatar_url || undefined} alt={user.full_name || "User"} />
                    <AvatarFallback>
                      {user.full_name?.charAt(0)?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {user.full_name || "Anonymous"}
                      {isCurrentUser && (
                        <Badge variant="secondary" className="ml-2 text-xs">
                          You
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">Level {user.current_level}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{Number(user.total_points).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">points</p>
                  </div>
                  {Number(user.badge_count) > 0 && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Award className="h-4 w-4" />
                      <span className="text-sm">{user.badge_count}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No rankings yet</p>
            <p className="text-sm">Be the first to earn points!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
