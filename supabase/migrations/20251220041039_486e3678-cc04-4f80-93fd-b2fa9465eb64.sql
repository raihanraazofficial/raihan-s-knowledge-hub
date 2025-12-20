-- Create saved_coupons table for users to save coupons for later use
CREATE TABLE public.saved_coupons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  saved_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, coupon_id)
);

-- Enable RLS
ALTER TABLE public.saved_coupons ENABLE ROW LEVEL SECURITY;

-- Users can view their own saved coupons
CREATE POLICY "Users can view their own saved coupons"
ON public.saved_coupons
FOR SELECT
USING (auth.uid() = user_id);

-- Users can save coupons for themselves
CREATE POLICY "Users can save coupons"
ON public.saved_coupons
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own saved coupons
CREATE POLICY "Users can delete their own saved coupons"
ON public.saved_coupons
FOR DELETE
USING (auth.uid() = user_id);