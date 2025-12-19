import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: "payment_verified" | "payment_rejected" | "course_access";
  to: string;
  customerName: string;
  productName: string;
  orderNumber?: string;
  courseName?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, to, customerName, productName, orderNumber, courseName }: NotificationRequest = await req.json();

    console.log(`Sending ${type} notification to ${to}`);

    let subject = "";
    let html = "";

    switch (type) {
      case "payment_verified":
        subject = "✅ Payment Verified - Order Confirmed";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #16a34a;">Payment Verified!</h1>
            <p>Dear ${customerName},</p>
            <p>Great news! Your payment for <strong>${productName}</strong> has been verified successfully.</p>
            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
            </div>
            <p>You now have full access to your purchase. Log in to your account to get started!</p>
            <p>Thank you for your purchase.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "payment_rejected":
        subject = "❌ Payment Could Not Be Verified";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #dc2626;">Payment Verification Issue</h1>
            <p>Dear ${customerName},</p>
            <p>Unfortunately, we could not verify your payment for <strong>${productName}</strong>.</p>
            <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
            </div>
            <p>Please ensure you have:</p>
            <ul>
              <li>Entered the correct transaction ID</li>
              <li>Sent the exact amount</li>
              <li>Used the correct payment number</li>
            </ul>
            <p>If you believe this is an error, please contact our support team with your transaction details.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "course_access":
        subject = "🎓 Course Access Granted - Start Learning!";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #2563eb;">Welcome to Your Course!</h1>
            <p>Dear ${customerName},</p>
            <p>You now have access to <strong>${courseName || productName}</strong>!</p>
            <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Course:</strong> ${courseName || productName}</p>
            </div>
            <p>Here's what you can do next:</p>
            <ul>
              <li>Log in to your student dashboard</li>
              <li>Start watching the course lessons</li>
              <li>Track your progress as you learn</li>
              <li>Get your certificate upon completion</li>
            </ul>
            <p>Happy learning!</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;
    }

    const emailResponse = await resend.emails.send({
      from: "Course Platform <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
