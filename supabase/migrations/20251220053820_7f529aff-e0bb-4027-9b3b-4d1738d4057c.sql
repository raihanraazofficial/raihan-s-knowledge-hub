-- Add cost_price field to digital_resources for breakeven analysis
ALTER TABLE public.digital_resources 
ADD COLUMN IF NOT EXISTS cost_price numeric DEFAULT 0;

-- Update sample products with cost prices
UPDATE public.digital_resources SET cost_price = 200 WHERE slug = 'power-systems-ebook';
UPDATE public.digital_resources SET cost_price = 400 WHERE slug = 'ml-templates-bundle';
UPDATE public.digital_resources SET cost_price = 150 WHERE slug = 'engineering-report-templates';
UPDATE public.digital_resources SET cost_price = 1800 WHERE slug = 'arduino-iot-kit';
UPDATE public.digital_resources SET cost_price = 3500 WHERE slug = 'raspberry-pi-bundle';
UPDATE public.digital_resources SET cost_price = 50 WHERE slug = 'python-cheatsheets';
UPDATE public.digital_resources SET cost_price = 100 WHERE slug = 'solar-installation-guide';
UPDATE public.digital_resources SET cost_price = 1200 WHERE slug = 'digital-multimeter';
UPDATE public.digital_resources SET cost_price = 250 WHERE slug = 'deep-learning-materials';
UPDATE public.digital_resources SET cost_price = 2200 WHERE slug = 'usb-oscilloscope';

-- Update product_analytics view to include cost and profit metrics
DROP VIEW IF EXISTS public.product_analytics;
CREATE VIEW public.product_analytics AS
SELECT 
  dr.id,
  dr.title,
  dr.sku,
  dr.price,
  dr.cost_price,
  dr.original_price,
  dr.stock_quantity,
  dr.low_stock_threshold,
  dr.is_physical,
  dr.category,
  dr.sales_count,
  -- Profit per unit
  (dr.price - COALESCE(dr.cost_price, 0)) as profit_per_unit,
  -- Profit margin percentage
  CASE 
    WHEN dr.price > 0 THEN ROUND(((dr.price - COALESCE(dr.cost_price, 0)) / dr.price * 100)::numeric, 2)
    ELSE 0
  END as profit_margin_percent,
  -- Total revenue from sales
  COALESCE((SELECT SUM(ps.total_price) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as total_revenue,
  -- Total cost of goods sold
  COALESCE((SELECT SUM(ps.quantity * COALESCE(dr.cost_price, 0)) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as total_cost,
  -- Total profit
  COALESCE((SELECT SUM(ps.total_price - (ps.quantity * COALESCE(dr.cost_price, 0))) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as total_profit,
  -- Units sold
  COALESCE((SELECT SUM(ps.quantity) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as units_sold,
  -- Order count
  COALESCE((SELECT COUNT(DISTINCT ps.order_id) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as order_count,
  -- Last sale date
  (SELECT MAX(ps.sold_at) FROM public.product_sales ps WHERE ps.product_id = dr.id) as last_sale_at,
  -- Low stock flag
  (dr.is_physical = true AND dr.stock_quantity <= dr.low_stock_threshold) as is_low_stock
FROM public.digital_resources dr;