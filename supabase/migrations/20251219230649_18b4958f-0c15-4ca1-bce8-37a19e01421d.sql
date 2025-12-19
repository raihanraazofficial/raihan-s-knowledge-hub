-- Create payment_history table to track all payment transactions
CREATE TABLE public.payment_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('payment', 'partial_payment', 'refund', 'adjustment')),
  payment_method TEXT,
  transaction_id TEXT,
  notes TEXT,
  processed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payment_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can manage payment history"
  ON public.payment_history
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Teachers can view payment history for their courses"
  ON public.payment_history
  FOR SELECT
  USING (
    has_role(auth.uid(), 'teacher'::app_role) AND
    EXISTS (
      SELECT 1 FROM public.courses
      WHERE courses.id = payment_history.course_id
      AND courses.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Teachers can insert payment history for their courses"
  ON public.payment_history
  FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'teacher'::app_role) AND
    EXISTS (
      SELECT 1 FROM public.courses
      WHERE courses.id = payment_history.course_id
      AND courses.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Users can view their own payment history"
  ON public.payment_history
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_payment_history_enrollment ON public.payment_history(enrollment_id);
CREATE INDEX idx_payment_history_user ON public.payment_history(user_id);
CREATE INDEX idx_payment_history_course ON public.payment_history(course_id);