-- Drop the security definer view and recreate as normal view
DROP VIEW IF EXISTS public.product_analytics;

-- Create view without security definer (uses invoker's permissions)
CREATE VIEW public.product_analytics AS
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