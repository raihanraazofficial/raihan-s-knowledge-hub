-- Create test lessons for the Test course
INSERT INTO public.course_lessons (course_id, title, description, order_index, duration_minutes, is_free, content)
VALUES 
  ('ed62421a-fcfe-424a-a1d3-9eee1df2c4db', 'Introduction to the Course', 'Welcome and course overview', 0, 10, true, 'Welcome to this course! In this lesson, we will cover the basics.'),
  ('ed62421a-fcfe-424a-a1d3-9eee1df2c4db', 'Core Concepts', 'Learn the fundamental concepts', 1, 20, false, 'In this lesson, we dive deep into the core concepts.'),
  ('ed62421a-fcfe-424a-a1d3-9eee1df2c4db', 'Practical Application', 'Apply what you have learned', 2, 30, false, 'Time to put theory into practice!'),
  ('ed62421a-fcfe-424a-a1d3-9eee1df2c4db', 'Final Assessment', 'Complete the final quiz', 3, 15, false, 'Complete the quiz to earn your certificate.')
ON CONFLICT DO NOTHING;

-- Update course duration
UPDATE public.courses SET duration_hours = 2 WHERE id = 'ed62421a-fcfe-424a-a1d3-9eee1df2c4db';