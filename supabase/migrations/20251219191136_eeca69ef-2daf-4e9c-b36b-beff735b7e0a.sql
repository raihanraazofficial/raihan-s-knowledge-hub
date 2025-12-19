-- Create badges table
CREATE TABLE public.badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT NOT NULL DEFAULT 'award',
  color TEXT NOT NULL DEFAULT '#f59e0b',
  category TEXT NOT NULL DEFAULT 'achievement',
  points_value INTEGER NOT NULL DEFAULT 10,
  requirement_type TEXT NOT NULL,
  requirement_value INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_badges table
CREATE TABLE public.user_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- Create user_points table
CREATE TABLE public.user_points (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  total_points INTEGER NOT NULL DEFAULT 0,
  current_level INTEGER NOT NULL DEFAULT 1,
  streak_days INTEGER NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create points_history table
CREATE TABLE public.points_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL,
  action_type TEXT NOT NULL,
  reference_id UUID,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_history ENABLE ROW LEVEL SECURITY;

-- Badges policies
CREATE POLICY "Anyone can view active badges" ON public.badges
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage badges" ON public.badges
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- User badges policies
CREATE POLICY "Anyone can view user badges" ON public.user_badges
  FOR SELECT USING (true);

CREATE POLICY "Users can earn badges" ON public.user_badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User points policies
CREATE POLICY "Anyone can view user points" ON public.user_points
  FOR SELECT USING (true);

CREATE POLICY "Users can manage their points" ON public.user_points
  FOR ALL USING (auth.uid() = user_id);

-- Points history policies
CREATE POLICY "Users can view their own history" ON public.points_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own history" ON public.points_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_user_points_updated_at
  BEFORE UPDATE ON public.user_points
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Create leaderboard view
CREATE OR REPLACE VIEW public.leaderboard AS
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

-- Insert default badges
INSERT INTO public.badges (name, description, icon, color, category, points_value, requirement_type, requirement_value) VALUES
  ('First Steps', 'Complete your first lesson', 'footprints', '#10b981', 'achievement', 10, 'lessons_completed', 1),
  ('Getting Started', 'Complete 5 lessons', 'book-open', '#3b82f6', 'achievement', 25, 'lessons_completed', 5),
  ('Dedicated Learner', 'Complete 25 lessons', 'graduation-cap', '#8b5cf6', 'achievement', 100, 'lessons_completed', 25),
  ('Course Master', 'Complete your first course', 'trophy', '#f59e0b', 'achievement', 50, 'courses_completed', 1),
  ('Multi-Course Champion', 'Complete 3 courses', 'medal', '#ef4444', 'achievement', 150, 'courses_completed', 3),
  ('Quiz Whiz', 'Pass your first quiz', 'check-circle', '#22c55e', 'achievement', 15, 'quizzes_passed', 1),
  ('Quiz Master', 'Pass 10 quizzes', 'brain', '#ec4899', 'achievement', 75, 'quizzes_passed', 10),
  ('On Fire', 'Maintain a 3-day streak', 'flame', '#f97316', 'streak', 30, 'streak_days', 3),
  ('Week Warrior', 'Maintain a 7-day streak', 'zap', '#eab308', 'streak', 70, 'streak_days', 7),
  ('Profile Pro', 'Complete your profile', 'user-check', '#6366f1', 'profile', 20, 'profile_complete', 1);