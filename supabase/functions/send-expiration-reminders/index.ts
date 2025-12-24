import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EnrollmentWithExpiry {
  enrollment_id: string;
  user_id: string;
  course_id: string;
  access_expires_at: string;
  student_email: string;
  student_name: string;
  course_title: string;
  days_remaining: number;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Checking for expiring enrollments...");

    // Get enrollments expiring in 7 days or 1 day
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const oneDayFromNow = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);

    // Format dates for SQL comparison
    const sevenDaysStart = new Date(sevenDaysFromNow);
    sevenDaysStart.setHours(0, 0, 0, 0);
    const sevenDaysEnd = new Date(sevenDaysFromNow);
    sevenDaysEnd.setHours(23, 59, 59, 999);

    const oneDayStart = new Date(oneDayFromNow);
    oneDayStart.setHours(0, 0, 0, 0);
    const oneDayEnd = new Date(oneDayFromNow);
    oneDayEnd.setHours(23, 59, 59, 999);

    // Get students with 7 days remaining
    const { data: sevenDayExpirations, error: sevenDayError } = await supabase
      .from('student_course_analytics')
      .select('enrollment_id, user_id, course_id, access_expires_at, student_email, student_name, course_title')
      .gte('access_expires_at', sevenDaysStart.toISOString())
      .lte('access_expires_at', sevenDaysEnd.toISOString())
      .eq('enrollment_status', 'active');

    if (sevenDayError) {
      console.error("Error fetching 7-day expirations:", sevenDayError);
    }

    // Get students with 1 day remaining
    const { data: oneDayExpirations, error: oneDayError } = await supabase
      .from('student_course_analytics')
      .select('enrollment_id, user_id, course_id, access_expires_at, student_email, student_name, course_title')
      .gte('access_expires_at', oneDayStart.toISOString())
      .lte('access_expires_at', oneDayEnd.toISOString())
      .eq('enrollment_status', 'active');

    if (oneDayError) {
      console.error("Error fetching 1-day expirations:", oneDayError);
    }

    const emailsSent: string[] = [];
    const errors: string[] = [];

    // Send 7-day reminders
    if (sevenDayExpirations && sevenDayExpirations.length > 0) {
      console.log(`Found ${sevenDayExpirations.length} enrollments expiring in 7 days`);
      
      for (const enrollment of sevenDayExpirations) {
        if (!enrollment.student_email) continue;

        try {
          await resend.emails.send({
            from: "Raihan Raaz <administrator@raihanraaz.me>",
            to: [enrollment.student_email],
            subject: `⚠️ Course Access Expiring Soon - 7 Days Left`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #f59e0b;">Your Course Access is Expiring Soon!</h1>
                <p>Dear ${enrollment.student_name || 'Student'},</p>
                <p>Your access to <strong>${enrollment.course_title}</strong> will expire in <strong>7 days</strong>.</p>
                <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 0;"><strong>Course:</strong> ${enrollment.course_title}</p>
                  <p style="margin: 10px 0 0 0;"><strong>Expires On:</strong> ${new Date(enrollment.access_expires_at).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}</p>
                </div>
                <p>To continue learning after this date, please renew your access.</p>
                <p>If you haven't completed the course yet, we recommend finishing the remaining lessons before your access expires.</p>
                <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
                  Best regards,<br>
                  The Team
                </p>
              </div>
            `,
          });

          emailsSent.push(`7-day: ${enrollment.student_email}`);
          console.log(`Sent 7-day reminder to ${enrollment.student_email}`);
        } catch (emailError) {
          console.error(`Failed to send email to ${enrollment.student_email}:`, emailError);
          errors.push(`${enrollment.student_email}: ${emailError}`);
        }
      }
    }

    // Send 1-day reminders
    if (oneDayExpirations && oneDayExpirations.length > 0) {
      console.log(`Found ${oneDayExpirations.length} enrollments expiring in 1 day`);
      
      for (const enrollment of oneDayExpirations) {
        if (!enrollment.student_email) continue;

        try {
          await resend.emails.send({
            from: "Raihan Raaz <administrator@raihanraaz.me>",
            to: [enrollment.student_email],
            subject: `🚨 URGENT: Course Access Expires Tomorrow!`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #dc2626;">Your Course Access Expires Tomorrow!</h1>
                <p>Dear ${enrollment.student_name || 'Student'},</p>
                <p>This is an urgent reminder that your access to <strong>${enrollment.course_title}</strong> will expire <strong>tomorrow</strong>.</p>
                <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
                  <p style="margin: 0;"><strong>Course:</strong> ${enrollment.course_title}</p>
                  <p style="margin: 10px 0 0 0;"><strong>Expires On:</strong> ${new Date(enrollment.access_expires_at).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}</p>
                </div>
                <p><strong>What you should do:</strong></p>
                <ul>
                  <li>Complete any remaining lessons today</li>
                  <li>Download any course materials you need</li>
                  <li>Contact support if you wish to extend your access</li>
                </ul>
                <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
                  Best regards,<br>
                  The Team
                </p>
              </div>
            `,
          });

          emailsSent.push(`1-day: ${enrollment.student_email}`);
          console.log(`Sent 1-day reminder to ${enrollment.student_email}`);
        } catch (emailError) {
          console.error(`Failed to send email to ${enrollment.student_email}:`, emailError);
          errors.push(`${enrollment.student_email}: ${emailError}`);
        }
      }
    }

    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      sevenDayExpirations: sevenDayExpirations?.length || 0,
      oneDayExpirations: oneDayExpirations?.length || 0,
      emailsSent: emailsSent.length,
      emailsSentDetails: emailsSent,
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Expiration reminder job completed:", result);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-expiration-reminders:", error);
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
