-- Update blog posts with sample featured images
UPDATE blog_posts 
SET featured_image = 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&h=600&fit=crop'
WHERE slug = 'lstm-load-forecasting';

UPDATE blog_posts 
SET featured_image = 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop'
WHERE slug = 'python-for-electrical-engineers';

UPDATE blog_posts 
SET featured_image = 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&h=600&fit=crop'
WHERE slug = 'smart-grid-technologies';