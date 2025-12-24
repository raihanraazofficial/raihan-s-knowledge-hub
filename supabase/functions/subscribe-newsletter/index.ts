import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const generateWelcomeEmail = (email: string) => `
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
            <td style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px 40px 30px; text-align: center;">
              <div style="font-size: 50px; margin-bottom: 10px;">🎉</div>
              <h1 style="margin: 0; color: #0f172a; font-size: 26px; font-weight: 700;">
                Welcome to the Newsletter!
              </h1>
              <p style="margin: 10px 0 0; color: rgba(0,0,0,0.7); font-size: 15px;">
                You're now part of an amazing community
              </p>
            </td>
          </tr>
          
          <!-- Body -->
          <tr>
            <td style="padding: 40px;">
              <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px; line-height: 1.6;">
                Hello there! 👋
              </p>
              <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
                Thank you for subscribing to <strong style="color: #f59e0b;">Raihan Raaz's Newsletter</strong>! You'll now receive exclusive updates directly to your inbox.
              </p>
              
              <!-- What You'll Get -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                    <h3 style="margin: 0 0 20px; color: #f59e0b; font-size: 16px; font-weight: 600;">
                      📬 What You'll Receive
                    </h3>
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                      <tr>
                        <td style="padding: 10px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 35px; color: #10b981; font-size: 18px;">🔬</td>
                              <td style="color: #e2e8f0; font-size: 14px;">Latest research updates & insights</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 35px; color: #10b981; font-size: 18px;">📚</td>
                              <td style="color: #e2e8f0; font-size: 14px;">New course announcements</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 35px; color: #10b981; font-size: 18px;">💡</td>
                              <td style="color: #e2e8f0; font-size: 14px;">Engineering tips & tutorials</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 35px; color: #10b981; font-size: 18px;">🎁</td>
                              <td style="color: #e2e8f0; font-size: 14px;">Exclusive discounts & offers</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <!-- CTA Buttons -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 30px;">
                <tr>
                  <td style="text-align: center;">
                    <a href="https://www.raihanraaz.me/courses" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #0f172a; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 5px;">
                      📚 Explore Courses
                    </a>
                    <a href="https://www.raihanraaz.me/blog" style="display: inline-block; background: #334155; color: #e2e8f0; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 5px;">
                      📝 Read Blog
                    </a>
                  </td>
                </tr>
              </table>
              
              <!-- Signature -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 30px;">
                <tr>
                  <td style="padding-top: 25px; border-top: 1px solid #334155;">
                    <p style="margin: 0; color: #94a3b8; font-size: 15px; line-height: 1.7;">
                      Best regards,<br>
                      <strong style="color: #e2e8f0;">Raihan Uddin Raaz</strong><br>
                      <span style="color: #64748b; font-size: 13px;">Researcher • Engineer • Programmer</span>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background: #0f172a; padding: 30px 40px; text-align: center; border-top: 1px solid #1e293b;">
              <p style="margin: 0 0 5px; color: #64748b; font-size: 12px;">
                You subscribed at www.raihanraaz.me
              </p>
              <p style="margin: 0 0 10px; color: #64748b; font-size: 13px;">
                © ${new Date().getFullYear()} Raihan Uddin Raaz. All rights reserved.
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
`;

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email } = await req.json();

    if (!email?.trim()) {
      return new Response(
        JSON.stringify({ error: "Email is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email address" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const sanitizedEmail = email.trim().toLowerCase();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { error: insertError } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: sanitizedEmail });

    if (insertError) {
      if (insertError.code === "23505") {
        return new Response(
          JSON.stringify({ error: "Already subscribed", alreadySubscribed: true }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw insertError;
    }

    console.log("Newsletter subscription:", sanitizedEmail);

    try {
      await resend.emails.send({
        from: "Raihan Raaz <administrator@raihanraaz.me>",
        to: [sanitizedEmail],
        subject: "🎉 Welcome to Raihan Raaz's Newsletter!",
        html: generateWelcomeEmail(sanitizedEmail),
      });
      console.log("Welcome email sent to:", sanitizedEmail);
    } catch (emailError) {
      console.error("Failed to send welcome email:", emailError);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Successfully subscribed!" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Newsletter subscription error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to subscribe" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
