import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ContactFormRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const generateNotificationEmail = (data: ContactFormRequest) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Logo -->
    <div style="text-align: center; margin-bottom: 20px;">
      <img src="https://raihanraaz.me/logo.ico" alt="RR Academy" style="height: 60px; width: 60px; border-radius: 50%; object-fit: cover;">
    </div>
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 16px 16px 0 0; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">
        ✉️ New Contact Message
      </h1>
      <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 14px;">
        From Raihan Raaz's Portfolio
      </p>
    </div>
    
    <!-- Content -->
    <div style="background: #ffffff; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
      <!-- Sender Info Card -->
      <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0;">
              <span style="color: #92400e; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">📧 From</span>
              <p style="margin: 4px 0 0 0; color: #1e293b; font-size: 16px; font-weight: 600;">${data.name}</p>
              <p style="margin: 2px 0 0 0; color: #64748b; font-size: 14px;">${data.email}</p>
            </td>
          </tr>
        </table>
      </div>
      
      <!-- Subject -->
      <div style="margin-bottom: 24px;">
        <span style="color: #64748b; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">📋 Subject</span>
        <p style="margin: 8px 0 0 0; color: #1e293b; font-size: 18px; font-weight: 600;">${data.subject}</p>
      </div>
      
      <!-- Message -->
      <div style="margin-bottom: 24px;">
        <span style="color: #64748b; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">💬 Message</span>
        <div style="margin-top: 12px; padding: 20px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #334155; font-size: 15px; line-height: 1.7; white-space: pre-wrap;">${data.message}</p>
        </div>
      </div>
      
      <!-- Reply CTA -->
      <div style="text-align: center; padding-top: 16px; border-top: 1px solid #e2e8f0;">
        <p style="color: #64748b; font-size: 14px; margin: 0 0 16px 0;">
          Reply directly to this email to respond to ${data.name}
        </p>
        <a href="mailto:${data.email}?subject=Re: ${encodeURIComponent(data.subject)}" 
           style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
          ↩️ Reply to ${data.name}
        </a>
      </div>
    </div>
    
    <!-- Footer -->
    <div style="text-align: center; padding: 24px;">
      <p style="color: #94a3b8; font-size: 12px; margin: 0;">
        Received via www.raihanraaz.me contact form
      </p>
      <p style="color: #cbd5e1; font-size: 11px; margin: 8px 0 0 0;">
        ${new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })}
      </p>
    </div>
  </div>
</body>
</html>
`;

const generateConfirmationEmail = (name: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Logo -->
    <div style="text-align: center; margin-bottom: 20px;">
      <img src="https://raihanraaz.me/logo.ico" alt="RR Academy" style="height: 60px; width: 60px; border-radius: 50%; object-fit: cover;">
    </div>
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 16px 16px 0 0; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">
        ✅ Message Received!
      </h1>
    </div>
    
    <!-- Content -->
    <div style="background: #ffffff; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
      <p style="color: #1e293b; font-size: 16px; line-height: 1.7; margin: 0 0 20px 0;">
        Hi <strong>${name}</strong>,
      </p>
      
      <p style="color: #475569; font-size: 15px; line-height: 1.7; margin: 0 0 20px 0;">
        Thank you for reaching out! I've received your message and will get back to you as soon as possible, typically within 24-48 hours.
      </p>
      
      <p style="color: #475569; font-size: 15px; line-height: 1.7; margin: 0 0 24px 0;">
        In the meantime, feel free to explore my courses and resources:
      </p>
      
      <!-- Quick Links -->
      <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 24px;">
        <a href="https://www.raihanraaz.me/courses" style="display: inline-block; background: #fef3c7; color: #92400e; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
          📚 View Courses
        </a>
        <a href="https://www.raihanraaz.me/products" style="display: inline-block; background: #f1f5f9; color: #475569; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
          🛒 Browse Products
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
        © ${new Date().getFullYear()} Raihan Uddin Raaz. All rights reserved.
      </p>
      <div style="margin-top: 12px;">
        <a href="https://www.linkedin.com/in/raihan-raaz/" style="color: #64748b; text-decoration: none; font-size: 12px; margin: 0 8px;">LinkedIn</a>
        <a href="https://github.com/raihan-raaz" style="color: #64748b; text-decoration: none; font-size: 12px; margin: 0 8px;">GitHub</a>
        <a href="https://www.raihanraaz.me" style="color: #64748b; text-decoration: none; font-size: 12px; margin: 0 8px;">Website</a>
      </div>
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
    const { name, email, subject, message }: ContactFormRequest = await req.json();

    // Validate inputs
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return new Response(
        JSON.stringify({ error: "All fields are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email address" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate lengths
    if (name.length > 100 || email.length > 255 || subject.length > 200 || message.length > 5000) {
      return new Response(
        JSON.stringify({ error: "Input too long" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Sanitize inputs
    const sanitizedData = {
      name: name.trim().replace(/[<>]/g, ''),
      email: email.trim().toLowerCase(),
      subject: subject.trim().replace(/[<>]/g, ''),
      message: message.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    };

    console.log("Sending contact form email from:", sanitizedData.name, sanitizedData.email);

    // Save to database
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { error: dbError } = await supabase
      .from("contact_submissions")
      .insert({
        name: sanitizedData.name,
        email: sanitizedData.email,
        subject: sanitizedData.subject,
        message: sanitizedData.message,
      });

    if (dbError) {
      console.error("Failed to save contact submission:", dbError);
    } else {
      console.log("Contact submission saved to database");
    }

    // Send notification email to owner
    const notificationResult = await resend.emails.send({
      from: "Contact Form <administrator@raihanraaz.me>",
      to: ["raihanraaz.official@gmail.com"],
      reply_to: sanitizedData.email,
      subject: `📩 New Contact: ${sanitizedData.subject}`,
      html: generateNotificationEmail(sanitizedData),
    });

    console.log("Notification email sent:", notificationResult);

    // Send confirmation email to sender
    const confirmationResult = await resend.emails.send({
      from: "Raihan Raaz <administrator@raihanraaz.me>",
      to: [sanitizedData.email],
      subject: "Thanks for reaching out! - Raihan Raaz",
      html: generateConfirmationEmail(sanitizedData.name),
    });

    console.log("Confirmation email sent:", confirmationResult);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Message sent successfully" 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in contact-form-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to send message" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
