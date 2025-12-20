-- Enable realtime for pages table
ALTER TABLE public.pages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pages;