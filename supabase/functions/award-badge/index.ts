import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000];

function calculateLevel(points: number): number {
  let level = 1;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (points >= LEVEL_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  return level;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { action_type, reference_id, points_override } = await req.json();

    console.log(`Processing action: ${action_type} for user: ${user.id}`);

    // Define points per action
    const POINTS_MAP: Record<string, number> = {
      lesson_completed: 10,
      quiz_passed: 20,
      course_completed: 100,
      login_bonus: 5,
      streak_bonus: 15,
      profile_updated: 0, // No points for profile update, only badge check
    };

    const pointsToAward = points_override || POINTS_MAP[action_type] || 0;

    // Get or create user points record
    let { data: userPoints } = await supabase
      .from("user_points")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (!userPoints) {
      const { data: newPoints, error: createError } = await supabase
        .from("user_points")
        .insert({
          user_id: user.id,
          total_points: 0,
          current_level: 1,
          streak_days: 0,
          last_activity_at: new Date().toISOString(),
        })
        .select()
        .single();
      
      if (createError) {
        console.error("Error creating user points:", createError);
        throw createError;
      }
      userPoints = newPoints;
    }

    const previousLevel = userPoints.current_level;
    const previousPoints = userPoints.total_points;

    // Record points in history
    if (pointsToAward > 0) {
      await supabase.from("points_history").insert({
        user_id: user.id,
        points: pointsToAward,
        action_type,
        reference_id,
        description: getActionDescription(action_type),
      });
    }

    // Update streak if needed
    let newStreakDays = userPoints.streak_days;
    const lastActivity = userPoints.last_activity_at ? new Date(userPoints.last_activity_at) : null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (lastActivity) {
      const lastActivityDate = new Date(lastActivity.getFullYear(), lastActivity.getMonth(), lastActivity.getDate());
      const daysDiff = Math.floor((today.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === 1) {
        // Consecutive day
        newStreakDays = userPoints.streak_days + 1;
      } else if (daysDiff > 1) {
        // Streak broken
        newStreakDays = 1;
      }
      // If same day, keep existing streak
    } else {
      newStreakDays = 1;
    }

    // Calculate new total and level
    const newTotalPoints = previousPoints + pointsToAward;
    const newLevel = calculateLevel(newTotalPoints);

    // Update user points
    await supabase
      .from("user_points")
      .update({
        total_points: newTotalPoints,
        current_level: newLevel,
        streak_days: newStreakDays,
        last_activity_at: now.toISOString(),
      })
      .eq("user_id", user.id);

    // Get user stats for badge checking
    const stats = await getUserStats(supabase, user.id);

    // Get all badges user doesn't have yet
    const { data: allBadges } = await supabase
      .from("badges")
      .select("*")
      .eq("is_active", true);

    const { data: userBadges } = await supabase
      .from("user_badges")
      .select("badge_id")
      .eq("user_id", user.id);

    const earnedBadgeIds = new Set(userBadges?.map(ub => ub.badge_id) || []);

    // Check which new badges the user qualifies for
    const newBadges: AwardResult["newBadges"] = [];
    let badgePointsBonus = 0;

    for (const badge of allBadges || []) {
      if (earnedBadgeIds.has(badge.id)) continue;

      const qualifies = checkBadgeQualification(badge, stats, newStreakDays);
      
      if (qualifies) {
        console.log(`User qualifies for badge: ${badge.name}`);
        
        // Award the badge
        const { error: badgeError } = await supabase
          .from("user_badges")
          .insert({
            user_id: user.id,
            badge_id: badge.id,
          });

        if (!badgeError) {
          newBadges.push({
            id: badge.id,
            name: badge.name,
            description: badge.description,
            icon: badge.icon,
            color: badge.color,
            points_value: badge.points_value,
          });
          badgePointsBonus += badge.points_value;

          // Record badge points in history
          await supabase.from("points_history").insert({
            user_id: user.id,
            points: badge.points_value,
            action_type: "badge_earned",
            reference_id: badge.id,
            description: `Earned badge: ${badge.name}`,
          });
        }
      }
    }

    // Update points with badge bonus if any
    let finalTotalPoints = newTotalPoints;
    let finalLevel = newLevel;
    
    if (badgePointsBonus > 0) {
      finalTotalPoints = newTotalPoints + badgePointsBonus;
      finalLevel = calculateLevel(finalTotalPoints);
      
      await supabase
        .from("user_points")
        .update({
          total_points: finalTotalPoints,
          current_level: finalLevel,
        })
        .eq("user_id", user.id);
    }

    const result: AwardResult = {
      newBadges,
      pointsEarned: pointsToAward + badgePointsBonus,
      newLevel: finalLevel > previousLevel ? finalLevel : null,
      previousLevel,
      totalPoints: finalTotalPoints,
    };

    console.log(`Result:`, result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in award-badge function:", error);
    return new Response(
      JSON.stringify({ error: "Failed to process achievement" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function getActionDescription(actionType: string): string {
  const descriptions: Record<string, string> = {
    lesson_completed: "Completed a lesson",
    quiz_passed: "Passed a quiz",
    course_completed: "Completed a course",
    login_bonus: "Daily login bonus",
    streak_bonus: "Streak bonus",
  };
  return descriptions[actionType] || actionType;
}

async function getUserStats(supabase: any, userId: string) {
  // Get completed lessons count
  const { count: lessonsCompleted } = await supabase
    .from("lesson_progress")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("completed", true);

  // Get passed quizzes count
  const { count: quizzesPassed } = await supabase
    .from("quiz_attempts")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("passed", true);

  // Get completed courses count
  const { count: coursesCompleted } = await supabase
    .from("enrollments")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "completed");

  // Check if profile is complete
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, bio")
    .eq("id", userId)
    .single();

  const profileComplete = profile?.full_name && profile?.avatar_url && profile?.bio;

  return {
    lessonsCompleted: lessonsCompleted || 0,
    quizzesPassed: quizzesPassed || 0,
    coursesCompleted: coursesCompleted || 0,
    profileComplete: !!profileComplete,
  };
}

function checkBadgeQualification(badge: any, stats: any, streakDays: number): boolean {
  switch (badge.requirement_type) {
    case "lessons_completed":
      return stats.lessonsCompleted >= badge.requirement_value;
    case "courses_completed":
      return stats.coursesCompleted >= badge.requirement_value;
    case "quizzes_passed":
      return stats.quizzesPassed >= badge.requirement_value;
    case "streak_days":
      return streakDays >= badge.requirement_value;
    case "profile_complete":
      return stats.profileComplete;
    default:
      return false;
  }
}
