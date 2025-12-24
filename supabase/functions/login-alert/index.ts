import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'https://esm.sh/resend@2.0.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LoginAlertRequest {
  userId: string;
  deviceType: string;
  browser: string;
  ipAddress?: string;
  loginTime: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Login alert notification triggered');
    
    const { userId, deviceType, browser, ipAddress, loginTime } = await req.json() as LoginAlertRequest;
    
    console.log(`Processing login alert for user: ${userId}`);
    console.log(`Device: ${deviceType}, Browser: ${browser}, IP: ${ipAddress || 'N/A'}`);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user profile and email
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', userId)
      .single();

    if (profileError || !profile?.email) {
      console.error('Could not fetch user profile:', profileError);
      return new Response(
        JSON.stringify({ error: 'User profile not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Sending login alert to: ${profile.email}`);

    // Check if this is a new device by looking at previous logins
    const { data: previousLogins } = await supabase
      .from('login_logs')
      .select('device_type, browser')
      .eq('user_id', userId)
      .eq('login_status', 'success')
      .order('created_at', { ascending: false })
      .limit(10);

    // Check if this device+browser combination has been used before
    const isNewDevice = !previousLogins?.some(
      log => log.device_type === deviceType && log.browser === browser
    );

    if (!isNewDevice) {
      console.log('This device/browser combination has been used before, skipping alert');
      return new Response(
        JSON.stringify({ message: 'Known device, no alert sent' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('New device detected, sending alert email');

    // Initialize Resend
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'Email service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const resend = new Resend(resendApiKey);

    // Format login time
    const formattedTime = new Date(loginTime).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });

    // Send email
    const { error: emailError } = await resend.emails.send({
      from: 'Security Alert <administrator@raihanraaz.me>',
      to: profile.email,
      subject: '🔐 New Login Detected on Your Account',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 0;">
            <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
              <div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 32px; border-radius: 16px 16px 0 0; text-align: center;">
                <h1 style="color: #f59e0b; margin: 0; font-size: 24px;">🔐 Security Alert</h1>
              </div>
              
              <div style="background: #ffffff; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  Hello ${profile.full_name || 'there'},
                </p>
                
                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  We detected a new login to your account from an unfamiliar device:
                </p>
                
                <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin-bottom: 24px;">
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Device:</td>
                      <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600; text-align: right;">${deviceType}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Browser:</td>
                      <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600; text-align: right;">${browser}</td>
                    </tr>
                    ${ipAddress ? `
                    <tr>
                      <td style="padding: 8px 0; color: #64748b; font-size: 14px;">IP Address:</td>
                      <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600; text-align: right;">${ipAddress}</td>
                    </tr>
                    ` : ''}
                    <tr>
                      <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Time:</td>
                      <td style="padding: 8px 0; color: #0f172a; font-size: 14px; font-weight: 600; text-align: right;">${formattedTime}</td>
                    </tr>
                  </table>
                </div>
                
                <p style="color: #334155; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                  If this was you, you can ignore this email. If you didn't log in from this device, please secure your account immediately by changing your password.
                </p>
                
                <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
                  <p style="color: #92400e; font-size: 14px; margin: 0;">
                    <strong>Wasn't you?</strong> Change your password immediately and review your account activity.
                  </p>
                </div>
                
                <p style="color: #64748b; font-size: 14px; line-height: 1.6; margin-top: 24px;">
                  Stay safe,<br>
                  The Security Team
                </p>
              </div>
              
              <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 24px;">
                This is an automated security notification. Please do not reply to this email.
              </p>
            </div>
          </body>
        </html>
      `,
    });

    if (emailError) {
      console.error('Failed to send email:', emailError);
      return new Response(
        JSON.stringify({ error: 'Failed to send email' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Login alert email sent successfully');

    return new Response(
      JSON.stringify({ success: true, message: 'Login alert sent' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in login-alert function:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});