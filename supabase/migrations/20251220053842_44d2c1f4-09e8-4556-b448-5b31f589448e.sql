-- Fix security definer view issue by recreating with SECURITY INVOKER
DROP VIEW IF EXISTS public.product_analytics;
CREATE VIEW public.product_analytics WITH (security_invoker = true) AS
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
  (dr.price - COALESCE(dr.cost_price, 0)) as profit_per_unit,
  CASE 
    WHEN dr.price > 0 THEN ROUND(((dr.price - COALESCE(dr.cost_price, 0)) / dr.price * 100)::numeric, 2)
    ELSE 0
  END as profit_margin_percent,
  COALESCE((SELECT SUM(ps.total_price) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as total_revenue,
  COALESCE((SELECT SUM(ps.quantity * COALESCE(dr.cost_price, 0)) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as total_cost,
  COALESCE((SELECT SUM(ps.total_price - (ps.quantity * COALESCE(dr.cost_price, 0))) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as total_profit,
  COALESCE((SELECT SUM(ps.quantity) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as units_sold,
  COALESCE((SELECT COUNT(DISTINCT ps.order_id) FROM public.product_sales ps WHERE ps.product_id = dr.id), 0) as order_count,
  (SELECT MAX(ps.sold_at) FROM public.product_sales ps WHERE ps.product_id = dr.id) as last_sale_at,
  (dr.is_physical = true AND dr.stock_quantity <= dr.low_stock_threshold) as is_low_stock
FROM public.digital_resources dr;