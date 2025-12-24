import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const BASE_URL = 'https://raihanraaz.me';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Generating dynamic sitemap...');

    // Fetch all content from database
    const [
      coursesRes,
      postsRes,
      productsRes,
      projectsRes,
      publicationsRes
    ] = await Promise.all([
      supabase.from('courses').select('slug, updated_at'),
      supabase.from('blog_posts').select('slug, updated_at, published_at').eq('status', 'published'),
      supabase.from('digital_resources').select('slug, updated_at'),
      supabase.from('projects').select('slug, updated_at').eq('status', 'completed'),
      supabase.from('publications').select('slug, updated_at')
    ]);

    const courses = coursesRes.data || [];
    const posts = postsRes.data || [];
    const products = productsRes.data || [];
    const projects = projectsRes.data || [];
    const publications = publicationsRes.data || [];

    const now = new Date().toISOString();

    // Static pages with priorities
    const staticPages = [
      { loc: '/', priority: '1.0', changefreq: 'daily' },
      { loc: '/about', priority: '0.9', changefreq: 'weekly' },
      { loc: '/cv', priority: '0.9', changefreq: 'weekly' },
      { loc: '/courses', priority: '0.9', changefreq: 'daily' },
      { loc: '/blog', priority: '0.9', changefreq: 'daily' },
      { loc: '/products', priority: '0.8', changefreq: 'daily' },
      { loc: '/projects', priority: '0.8', changefreq: 'weekly' },
      { loc: '/publications', priority: '0.9', changefreq: 'weekly' },
      { loc: '/contact', priority: '0.7', changefreq: 'monthly' },
      { loc: '/auth', priority: '0.3', changefreq: 'monthly' },
    ];

    // Build sitemap XML
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
`;

    // Add static pages
    for (const page of staticPages) {
      sitemap += `  <url>
    <loc>${BASE_URL}${page.loc}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>
`;
    }

    // Add courses
    for (const course of courses) {
      sitemap += `  <url>
    <loc>${BASE_URL}/courses/${course.slug}</loc>
    <lastmod>${course.updated_at || now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
    }

    // Add blog posts (high priority for fresh content)
    for (const post of posts) {
      sitemap += `  <url>
    <loc>${BASE_URL}/blog/${post.slug}</loc>
    <lastmod>${post.updated_at || post.published_at || now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
    }

    // Add products
    for (const product of products) {
      sitemap += `  <url>
    <loc>${BASE_URL}/products/${product.slug}</loc>
    <lastmod>${product.updated_at || now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`;
    }

    // Add projects
    for (const project of projects) {
      sitemap += `  <url>
    <loc>${BASE_URL}/projects/${project.slug}</loc>
    <lastmod>${project.updated_at || now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
`;
    }

    // Add publications
    for (const pub of publications) {
      sitemap += `  <url>
    <loc>${BASE_URL}/publications/${pub.slug}</loc>
    <lastmod>${pub.updated_at || now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
`;
    }

    sitemap += `</urlset>`;

    console.log(`Sitemap generated with ${staticPages.length + courses.length + posts.length + products.length + projects.length + publications.length} URLs`);

    return new Response(sitemap, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
      },
    });
  } catch (error) {
    console.error('Error generating sitemap:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate sitemap' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});