-- Drop and recreate leaderboard view with security_invoker
DROP VIEW IF EXISTS public.leaderboard;

CREATE VIEW public.leaderboard 
WITH (security_invoker = true) AS
SELECT 
  up.user_id,
  p.full_name,
  p.avatar_url,
  up.total_points,
  up.current_level,
  up.streak_days,
  COUNT(DISTINCT ub.badge_id) as badge_count,
  RANK() OVER (ORDER BY up.total_points DESC) as rank
FROM public.user_points up
LEFT JOIN public.profiles p ON p.id = up.user_id
LEFT JOIN public.user_badges ub ON ub.user_id = up.user_id
GROUP BY up.user_id, p.full_name, p.avatar_url, up.total_points, up.current_level, up.streak_days
ORDER BY up.total_points DESC;