const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const BASE_URL = 'https://raihanraaz.me';
const SITEMAP_URL = `${BASE_URL}/sitemap.xml`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Pinging search engines for sitemap update...');

    // Ping Google
    const googlePingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(SITEMAP_URL)}`;
    
    // Ping Bing/IndexNow
    const bingPingUrl = `https://www.bing.com/ping?sitemap=${encodeURIComponent(SITEMAP_URL)}`;

    const results = await Promise.allSettled([
      fetch(googlePingUrl),
      fetch(bingPingUrl),
    ]);

    const googleResult = results[0];
    const bingResult = results[1];

    console.log('Google ping:', googleResult.status === 'fulfilled' ? googleResult.value.status : 'failed');
    console.log('Bing ping:', bingResult.status === 'fulfilled' ? bingResult.value.status : 'failed');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Search engines pinged successfully',
        google: googleResult.status === 'fulfilled' ? googleResult.value.status : 'failed',
        bing: bingResult.status === 'fulfilled' ? bingResult.value.status : 'failed',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error pinging search engines:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to ping search engines' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});