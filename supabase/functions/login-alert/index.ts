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
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Login alert notification triggered');
    
    const { userId, deviceType, browser, ipAddress, loginTime } = await req.json() as LoginAlertRequest;
    
    console.log(`Processing login alert for user: ${userId}`);
    console.log(`Device: ${deviceType}, Browser: ${browser}, IP: ${ipAddress || 'N/A'}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

    const { data: previousLogins } = await supabase
      .from('login_logs')
      .select('device_type, browser')
      .eq('user_id', userId)
      .eq('login_status', 'success')
      .order('created_at', { ascending: false })
      .limit(10);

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

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'Email service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const resend = new Resend(resendApiKey);

    const formattedTime = new Date(loginTime).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });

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
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #0f172a;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 40px 40px 30px; text-align: center;">
              <div style="width: 70px; height: 70px; background: rgba(255,255,255,0.2); border-radius: 50%; margin: 0 auto 15px; line-height: 70px;">
                <span style="font-size: 35px;">🔐</span>
              </div>
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700;">
                Security Alert
              </h1>
              <p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">
                New login detected on your account
              </p>
            </td>
          </tr>
          
          <!-- Body -->
          <tr>
            <td style="padding: 40px;">
              <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px; line-height: 1.6;">
                Hello ${profile.full_name || 'there'} 👋
              </p>
              <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
                We detected a new login to your RR Academy account from an unfamiliar device. Here are the details:
              </p>
              
              <!-- Login Details Box -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="background: #1e293b; border-radius: 12px; padding: 25px; border-left: 4px solid #ef4444;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 13px;">📱 Device</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #e2e8f0; font-size: 14px; font-weight: 600;">${deviceType}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 13px;">🌐 Browser</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #e2e8f0; font-size: 14px; font-weight: 600;">${browser}</span>
                        </td>
                      </tr>
                      ${ipAddress ? `
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 13px;">📍 IP Address</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #f59e0b; font-size: 14px; font-family: monospace;">${ipAddress}</span>
                        </td>
                      </tr>
                      ` : ''}
                      <tr>
                        <td style="padding: 10px 0;">
                          <span style="color: #64748b; font-size: 13px;">🕐 Time</span>
                        </td>
                        <td style="padding: 10px 0; text-align: right;">
                          <span style="color: #e2e8f0; font-size: 14px;">${formattedTime}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <!-- Was this you? -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
                <tr>
                  <td style="background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 20px;">
                    <h4 style="margin: 0 0 10px; color: #10b981; font-size: 14px; font-weight: 600;">
                      ✅ Was this you?
                    </h4>
                    <p style="margin: 0; color: #94a3b8; font-size: 13px; line-height: 1.6;">
                      If you recognize this login, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
              
              <!-- Not you? Warning -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 15px;">
                <tr>
                  <td style="background: rgba(239, 68, 68, 0.1); border-radius: 12px; padding: 20px;">
                    <h4 style="margin: 0 0 10px; color: #f87171; font-size: 14px; font-weight: 600;">
                      ⚠️ Wasn't you?
                    </h4>
                    <p style="margin: 0 0 15px; color: #94a3b8; font-size: 13px; line-height: 1.6;">
                      If you don't recognize this activity, please take immediate action:
                    </p>
                    <a href="https://www.raihanraaz.me/profile-settings" style="display: inline-block; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; text-decoration: none; padding: 12px 25px; border-radius: 8px; font-weight: 600; font-size: 14px;">
                      🔑 Change Password Now
                    </a>
                  </td>
                </tr>
              </table>
              
              <!-- Security Tips -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
                <tr>
                  <td style="padding-top: 20px; border-top: 1px solid #334155;">
                    <h4 style="margin: 0 0 15px; color: #f59e0b; font-size: 14px; font-weight: 600;">
                      🛡️ Security Tips
                    </h4>
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                      <tr>
                        <td style="padding: 5px 0; color: #94a3b8; font-size: 13px;">• Use a strong, unique password</td>
                      </tr>
                      <tr>
                        <td style="padding: 5px 0; color: #94a3b8; font-size: 13px;">• Enable two-factor authentication</td>
                      </tr>
                      <tr>
                        <td style="padding: 5px 0; color: #94a3b8; font-size: 13px;">• Never share your login credentials</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background: #0f172a; padding: 30px 40px; text-align: center; border-top: 1px solid #1e293b;">
              <p style="margin: 0 0 5px; color: #64748b; font-size: 12px;">
                This is an automated security notification
              </p>
              <p style="margin: 0 0 10px; color: #64748b; font-size: 13px;">
                © 2025 RR Academy by Raihan Raaz
              </p>
              <p style="margin: 0; color: #475569; font-size: 12px;">
                <a href="https://www.raihanraaz.me" style="color: #f59e0b; text-decoration: none;">www.raihanraaz.me</a>
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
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
