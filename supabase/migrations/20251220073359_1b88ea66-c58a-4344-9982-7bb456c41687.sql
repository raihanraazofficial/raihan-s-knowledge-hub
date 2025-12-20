-- Add delivery charge fields to digital_resources for per-product pricing
ALTER TABLE public.digital_resources 
ADD COLUMN IF NOT EXISTS inside_dhaka_delivery_per_kg NUMERIC(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS outside_dhaka_delivery_per_kg NUMERIC(10,2) DEFAULT 0;

-- Add replacement tracking to orders
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS is_replacement BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS replaced_at TIMESTAMP WITH TIME ZONE;