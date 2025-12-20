-- Add inventory and analytics columns to digital_resources
ALTER TABLE public.digital_resources 
ADD COLUMN IF NOT EXISTS sku TEXT,
ADD COLUMN IF NOT EXISTS stock_quantity INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS is_physical BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS weight_kg DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS dimensions TEXT,
ADD COLUMN IF NOT EXISTS sales_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS tags TEXT[];

-- Create product sales tracking table
CREATE TABLE IF NOT EXISTS public.product_sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.digital_resources(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  sold_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  customer_email TEXT,
  customer_name TEXT
);

-- Enable RLS
ALTER TABLE public.product_sales ENABLE ROW LEVEL SECURITY;

-- Policies for product_sales - admins can manage
CREATE POLICY "Admins can manage product sales" 
ON public.product_sales 
FOR ALL 
USING (public.has_role(auth.uid(), 'admin'));

-- Public read for reports
CREATE POLICY "Public can view sales for analytics"
ON public.product_sales
FOR SELECT
USING (true);

-- Create inventory logs table
CREATE TABLE IF NOT EXISTS public.inventory_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.digital_resources(id) ON DELETE CASCADE,
  change_type TEXT NOT NULL, -- 'sale', 'restock', 'adjustment'
  quantity_change INTEGER NOT NULL,
  previous_quantity INTEGER,
  new_quantity INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;

-- Policies for inventory_logs
CREATE POLICY "Admins can manage inventory logs" 
ON public.inventory_logs 
FOR ALL 
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public can view inventory logs"
ON public.inventory_logs
FOR SELECT
USING (true);

-- Create view for product analytics
CREATE OR REPLACE VIEW public.product_analytics AS
SELECT 
  dr.id,
  dr.title,
  dr.sku,
  dr.price,
  dr.stock_quantity,
  dr.low_stock_threshold,
  dr.is_physical,
  dr.category,
  dr.sales_count,
  COALESCE(SUM(ps.total_price), 0) as total_revenue,
  COALESCE(COUNT(ps.id), 0) as order_count,
  COALESCE(SUM(ps.quantity), 0) as units_sold,
  MAX(ps.sold_at) as last_sale_at,
  CASE WHEN dr.stock_quantity <= dr.low_stock_threshold THEN true ELSE false END as is_low_stock
FROM public.digital_resources dr
LEFT JOIN public.product_sales ps ON dr.id = ps.product_id
GROUP BY dr.id, dr.title, dr.sku, dr.price, dr.stock_quantity, dr.low_stock_threshold, dr.is_physical, dr.category, dr.sales_count;

-- Function to update inventory and log changes
CREATE OR REPLACE FUNCTION public.update_inventory(
  p_product_id UUID,
  p_quantity_change INTEGER,
  p_change_type TEXT,
  p_notes TEXT DEFAULT NULL,
  p_user_id UUID DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous_quantity INTEGER;
  v_new_quantity INTEGER;
BEGIN
  SELECT stock_quantity INTO v_previous_quantity FROM digital_resources WHERE id = p_product_id;
  v_new_quantity := GREATEST(0, v_previous_quantity + p_quantity_change);
  
  UPDATE digital_resources SET stock_quantity = v_new_quantity WHERE id = p_product_id;
  
  INSERT INTO inventory_logs (product_id, change_type, quantity_change, previous_quantity, new_quantity, notes, created_by)
  VALUES (p_product_id, p_change_type, p_quantity_change, v_previous_quantity, v_new_quantity, p_notes, p_user_id);
END;
$$;

-- Function to record sale and update inventory
CREATE OR REPLACE FUNCTION public.record_product_sale(
  p_product_id UUID,
  p_order_id UUID,
  p_quantity INTEGER,
  p_unit_price DECIMAL,
  p_customer_email TEXT DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO product_sales (product_id, order_id, quantity, unit_price, total_price, customer_email, customer_name)
  VALUES (p_product_id, p_order_id, p_quantity, p_unit_price, p_quantity * p_unit_price, p_customer_email, p_customer_name);
  
  UPDATE digital_resources 
  SET stock_quantity = GREATEST(0, stock_quantity - p_quantity),
      sales_count = COALESCE(sales_count, 0) + p_quantity
  WHERE id = p_product_id;
  
  INSERT INTO inventory_logs (product_id, change_type, quantity_change, notes)
  VALUES (p_product_id, 'sale', -p_quantity, 'Order: ' || p_order_id::text);
END;
$$;