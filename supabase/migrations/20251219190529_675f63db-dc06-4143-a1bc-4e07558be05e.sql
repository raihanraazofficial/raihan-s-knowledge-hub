-- Create lesson progress for user (mark first 3 lessons as completed)
INSERT INTO public.lesson_progress (user_id, lesson_id, completed, completed_at)
VALUES 
  ('a692b61b-6ce8-42e0-b36b-f1e024a4aa38', '275e4d43-1fd4-497c-90c2-214ea12a5b93', true, NOW() - INTERVAL '3 days'),
  ('a692b61b-6ce8-42e0-b36b-f1e024a4aa38', '63a99078-a950-4941-b29c-09e28aff2a79', true, NOW() - INTERVAL '2 days'),
  ('a692b61b-6ce8-42e0-b36b-f1e024a4aa38', 'bb9fe8e0-67b9-44bb-90b2-eeefda171d10', true, NOW() - INTERVAL '1 day')
ON CONFLICT DO NOTHING;

-- Create a simple quiz question for the final lesson
INSERT INTO public.quiz_questions (lesson_id, question, question_type, options, correct_answer, explanation)
VALUES 
  ('c6a20346-0a2b-4cda-889e-06cf39fbcf71', 'What is the main purpose of this course?', 'multiple_choice', '["To learn basics", "To get certified", "To practice skills", "All of the above"]', 3, 'This course covers all these aspects!')
ON CONFLICT DO NOTHING;

-- Update enrollment progress
UPDATE public.enrollments 
SET progress_percent = 75 
WHERE user_id = 'a692b61b-6ce8-42e0-b36b-f1e024a4aa38' 
AND course_id = 'ed62421a-fcfe-424a-a1d3-9eee1df2c4db';