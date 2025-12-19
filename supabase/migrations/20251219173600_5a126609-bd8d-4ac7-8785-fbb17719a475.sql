INSERT INTO public.user_roles (user_id, role)
VALUES ('a692b61b-6ce8-42e0-b36b-f1e024a4aa38', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;