import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const RATE_LIMIT_WINDOW_MS = 60 * 1000 // 1 minute
const MAX_ATTEMPTS_PER_WINDOW = 10 // 10 attempts per minute

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get client IP for rate limiting
    const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown'

    console.log(`Certificate verification request from IP: ${clientIP}`)

    // Check rate limit
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString()
    
    const { data: rateLimitData } = await supabase
      .from('verification_rate_limits')
      .select('*')
      .eq('ip_address', clientIP)
      .gte('window_start', windowStart)
      .single()

    if (rateLimitData && rateLimitData.attempts >= MAX_ATTEMPTS_PER_WINDOW) {
      console.log(`Rate limit exceeded for IP: ${clientIP}`)
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          retryAfter: 60
        }),
        { 
          status: 429, 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'Retry-After': '60'
          } 
        }
      )
    }

    // Update or insert rate limit record
    if (rateLimitData) {
      await supabase
        .from('verification_rate_limits')
        .update({ attempts: rateLimitData.attempts + 1 })
        .eq('id', rateLimitData.id)
    } else {
      await supabase
        .from('verification_rate_limits')
        .insert({ 
          ip_address: clientIP, 
          attempts: 1, 
          window_start: new Date().toISOString() 
        })
    }

    // Parse request body
    const { certificateNumber } = await req.json()

    if (!certificateNumber || typeof certificateNumber !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Certificate number is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Sanitize input
    const sanitizedCertNumber = certificateNumber.trim().substring(0, 100)

    console.log(`Verifying certificate: ${sanitizedCertNumber}`)

    // Query certificate with limited fields for privacy
    const { data: certificate, error: certError } = await supabase
      .from('certificates')
      .select(`
        certificate_number,
        issued_at,
        completion_date,
        is_revoked,
        course_title,
        courses (
          title,
          duration_hours
        )
      `)
      .eq('certificate_number', sanitizedCertNumber)
      .single()

    if (certError || !certificate) {
      console.log(`Certificate not found: ${sanitizedCertNumber}`)
      return new Response(
        JSON.stringify({ 
          valid: false, 
          message: 'Certificate not found' 
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if revoked
    if (certificate.is_revoked) {
      console.log(`Certificate revoked: ${sanitizedCertNumber}`)
      return new Response(
        JSON.stringify({ 
          valid: false, 
          message: 'This certificate has been revoked' 
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get course info - courses is an object when using .single()
    const courseData = certificate.courses as { title?: string; duration_hours?: number } | null

    // Return limited info for privacy (no student name or personal details)
    console.log(`Certificate verified successfully: ${sanitizedCertNumber}`)
    return new Response(
      JSON.stringify({
        valid: true,
        certificate: {
          certificate_number: certificate.certificate_number,
          course_title: certificate.course_title || courseData?.title,
          issued_at: certificate.issued_at || certificate.completion_date,
          duration_hours: courseData?.duration_hours
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error verifying certificate:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
