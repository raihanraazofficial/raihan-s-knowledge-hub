-- Add product_type to coupons to distinguish between courses and digital products
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS product_type text DEFAULT 'all' CHECK (product_type IN ('all', 'course', 'digital'));

-- Add applicable_products for digital products (parallel to applicable_courses)
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS applicable_products uuid[] DEFAULT '{}';

-- Add teacher_id to courses for teacher assignment
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS teacher_id uuid REFERENCES auth.users(id);

-- Insert Course Master badge with proper requirement_type
INSERT INTO public.badges (name, description, icon, color, category, requirement_type, requirement_value, points_value, is_active)
VALUES 
  ('Course Master', 'Complete your first course', 'graduation-cap', '#8b5cf6', 'learning', 'courses_completed', 1, 50, true),
  ('Learning Champion', 'Complete 5 courses', 'trophy', '#f59e0b', 'learning', 'courses_completed', 5, 200, true),
  ('Knowledge Expert', 'Complete 10 courses', 'crown', '#ef4444', 'learning', 'courses_completed', 10, 500, true)
ON CONFLICT DO NOTHING;