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
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 16px 16px 0 0; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">
        🎉 Welcome to the Newsletter!
      </h1>
    </div>
    
    <!-- Content -->
    <div style="background: #ffffff; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
      <p style="color: #1e293b; font-size: 16px; line-height: 1.7; margin: 0 0 20px 0;">
        Thank you for subscribing to <strong>Raihan Raaz's Newsletter</strong>!
      </p>
      
      <p style="color: #475569; font-size: 15px; line-height: 1.7; margin: 0 0 20px 0;">
        You'll now receive:
      </p>
      
      <ul style="color: #475569; font-size: 15px; line-height: 2; padding-left: 20px; margin: 0 0 24px 0;">
        <li>🔬 Latest research updates and insights</li>
        <li>📚 New course announcements</li>
        <li>💡 Engineering tips and tutorials</li>
        <li>🎁 Exclusive discounts on courses and products</li>
      </ul>
      
      <div style="text-align: center; padding: 24px 0; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; margin: 24px 0;">
        <p style="color: #64748b; font-size: 14px; margin: 0 0 16px 0;">Explore what's available:</p>
        <a href="https://www.raihanraaz.me/courses" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; margin: 0 8px;">
          📚 Courses
        </a>
        <a href="https://www.raihanraaz.me/blog" style="display: inline-block; background: #f1f5f9; color: #475569; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; margin: 0 8px;">
          📝 Blog
        </a>
      </div>
      
      <p style="color: #475569; font-size: 15px; line-height: 1.7; margin: 0;">
        Best regards,<br>
        <strong style="color: #1e293b;">Raihan Uddin Raaz</strong><br>
        <span style="color: #64748b; font-size: 14px;">Researcher • Engineer • Programmer</span>
      </p>
    </div>
    
    <!-- Footer -->
    <div style="text-align: center; padding: 24px;">
      <p style="color: #94a3b8; font-size: 12px; margin: 0;">
        You're receiving this because you subscribed at www.raihanraaz.me
      </p>
      <p style="color: #cbd5e1; font-size: 11px; margin: 8px 0 0 0;">
        © ${new Date().getFullYear()} Raihan Uddin Raaz. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
`;

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email } = await req.json();

    // Validate email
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

    // Insert into database
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { error: insertError } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: sanitizedEmail });

    if (insertError) {
      if (insertError.code === "23505") {
        // Duplicate email
        return new Response(
          JSON.stringify({ error: "Already subscribed", alreadySubscribed: true }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw insertError;
    }

    console.log("Newsletter subscription:", sanitizedEmail);

    // Send welcome email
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
      // Don't fail the subscription if email fails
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
