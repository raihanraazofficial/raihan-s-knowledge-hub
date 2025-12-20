-- Add shipment tracking fields to orders table for physical products
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS is_physical_product boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS shipment_status text DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS courier_name text,
ADD COLUMN IF NOT EXISTS tracking_number text,
ADD COLUMN IF NOT EXISTS shipping_address text,
ADD COLUMN IF NOT EXISTS shipment_notes text,
ADD COLUMN IF NOT EXISTS shipped_at timestamptz,
ADD COLUMN IF NOT EXISTS delivered_at timestamptz;

-- Create shipment tracking history table
CREATE TABLE IF NOT EXISTS public.shipment_tracking (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  location text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.shipment_tracking ENABLE ROW LEVEL SECURITY;

-- Allow admins to manage shipment tracking
CREATE POLICY "Admins can manage shipment tracking" ON public.shipment_tracking
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Allow users to view their own shipment tracking
CREATE POLICY "Users can view own shipment tracking" ON public.shipment_tracking
  FOR SELECT USING (
    order_id IN (SELECT id FROM public.orders WHERE user_id = auth.uid())
  );

-- Add fixed costs field for breakeven calculation
ALTER TABLE public.digital_resources
ADD COLUMN IF NOT EXISTS fixed_costs numeric DEFAULT 0;