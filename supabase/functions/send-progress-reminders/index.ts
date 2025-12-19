import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Checking for inactive students with incomplete courses...");

    // Get students who haven't visited their incomplete courses in 7+ days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Get enrollments with progress < 100% that haven't been updated recently
    const { data: inactiveEnrollments, error } = await supabase
      .from('student_course_analytics')
      .select('*')
      .eq('enrollment_status', 'active')
      .lt('progress_percent', 100)
      .or('lessons_completed.gt.0,lessons_completed.is.null');

    if (error) {
      console.error("Error fetching inactive enrollments:", error);
      throw error;
    }

    const emailsSent: string[] = [];
    const errors: string[] = [];

    if (inactiveEnrollments && inactiveEnrollments.length > 0) {
      console.log(`Found ${inactiveEnrollments.length} incomplete enrollments to check`);

      // Check each enrollment's last activity
      for (const enrollment of inactiveEnrollments) {
        if (!enrollment.student_email || !enrollment.course_id) continue;

        // Get last lesson progress update for this user and course
        const { data: lastProgress } = await supabase
          .from('lesson_progress')
          .select('updated_at')
          .eq('user_id', enrollment.user_id)
          .in('lesson_id', 
            (await supabase
              .from('course_lessons')
              .select('id')
              .eq('course_id', enrollment.course_id)
            ).data?.map((l: any) => l.id) || []
          )
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const lastActivity = lastProgress?.updated_at 
          ? new Date(lastProgress.updated_at) 
          : new Date(enrollment.enrolled_at || Date.now());

        // Only send reminder if inactive for 7+ days
        if (lastActivity >= sevenDaysAgo) continue;

        const daysSinceActivity = Math.floor((Date.now() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));
        const progress = enrollment.progress_percent || 0;
        const lessonsLeft = (enrollment.total_lessons || 0) - (enrollment.lessons_completed || 0);

        try {
          await resend.emails.send({
            from: "Course Platform <onboarding@resend.dev>",
            to: [enrollment.student_email],
            subject: `📚 Continue Your Learning Journey - ${enrollment.course_title}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #f59e0b;">We Miss You!</h1>
                <p>Dear ${enrollment.student_name || 'Student'},</p>
                <p>It's been <strong>${daysSinceActivity} days</strong> since you last visited your course. Don't let your progress slip away!</p>
                
                <div style="background: linear-gradient(135deg, #1e293b 0%, #334155 100%); padding: 20px; border-radius: 12px; margin: 20px 0; color: white;">
                  <h2 style="margin: 0 0 15px 0; color: #f59e0b;">${enrollment.course_title}</h2>
                  
                  <div style="background: #475569; border-radius: 8px; height: 10px; margin: 10px 0;">
                    <div style="background: #f59e0b; border-radius: 8px; height: 10px; width: ${progress}%;"></div>
                  </div>
                  <p style="margin: 10px 0 0 0; font-size: 14px;">
                    <strong>${progress}% complete</strong> • ${lessonsLeft} lessons remaining
                  </p>
                </div>

                <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <p style="margin: 0; font-weight: bold;">💡 Quick Tip:</p>
                  <p style="margin: 10px 0 0 0;">Even 15 minutes of learning a day can help you complete your course and earn your certificate!</p>
                </div>

                <p style="text-align: center; margin: 30px 0;">
                  <a href="${supabaseUrl.replace('.supabase.co', '.lovable.app')}/learn/${enrollment.course_id}" 
                     style="background: #f59e0b; color: #1e293b; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                    Continue Learning →
                  </a>
                </p>

                <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
                  Keep learning,<br>
                  The Course Platform Team
                </p>
                
                <p style="color: #9ca3af; font-size: 12px; margin-top: 20px; border-top: 1px solid #e5e7eb; padding-top: 15px;">
                  You're receiving this because you enrolled in a course on our platform. 
                </p>
              </div>
            `,
          });

          emailsSent.push(`${enrollment.student_email} (${daysSinceActivity} days inactive, ${progress}% progress)`);
          console.log(`Sent progress reminder to ${enrollment.student_email}`);
        } catch (emailError: any) {
          console.error(`Failed to send email to ${enrollment.student_email}:`, emailError);
          errors.push(`${enrollment.student_email}: ${emailError.message}`);
        }
      }
    }

    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      totalEnrollmentsChecked: inactiveEnrollments?.length || 0,
      emailsSent: emailsSent.length,
      emailsSentDetails: emailsSent,
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Progress reminder job completed:", result);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-progress-reminders:", error);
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
