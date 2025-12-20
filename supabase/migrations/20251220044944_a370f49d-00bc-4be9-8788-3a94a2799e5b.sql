-- Enable REPLICA IDENTITY FULL for courses table to ensure complete row data in realtime
ALTER TABLE public.courses REPLICA IDENTITY FULL;