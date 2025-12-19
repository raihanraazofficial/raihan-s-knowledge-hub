import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CertificateRequest {
  userId: string;
  courseId: string;
  adminOverride?: boolean;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { userId, courseId, adminOverride = false }: CertificateRequest = await req.json();

    console.log(`Generate certificate request: userId=${userId}, courseId=${courseId}, adminOverride=${adminOverride}`);

    if (!userId || !courseId) {
      return new Response(
        JSON.stringify({ error: "userId and courseId are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get course info
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id, title")
      .eq("id", courseId)
      .single();

    if (courseError || !course) {
      return new Response(
        JSON.stringify({ error: "Course not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", userId)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "User profile not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check enrollment status - skip status check for admin override
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("*")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .single();

    if (enrollmentError || !enrollment) {
      return new Response(
        JSON.stringify({ error: "No enrollment found" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get all lessons for this course
    const { data: lessons, error: lessonsError } = await supabase
      .from("course_lessons")
      .select("id")
      .eq("course_id", courseId);

    if (lessonsError) {
      throw lessonsError;
    }

    // Check if all lessons are completed
    const { data: lessonProgress, error: progressError } = await supabase
      .from("lesson_progress")
      .select("lesson_id, completed")
      .eq("user_id", userId)
      .in("lesson_id", lessons?.map(l => l.id) || []);

    if (progressError) {
      throw progressError;
    }

    const completedLessons = lessonProgress?.filter(p => p.completed).length || 0;
    const totalLessons = lessons?.length || 0;

    // Skip completion checks if admin override is enabled
    if (!adminOverride) {
      if (completedLessons < totalLessons) {
        return new Response(
          JSON.stringify({ 
            error: "Course not completed", 
            completedLessons, 
            totalLessons 
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      console.log(`Admin override enabled - skipping completion check (${completedLessons}/${totalLessons} lessons completed)`);
    }

    // Get quiz questions for all lessons
    const { data: quizQuestions, error: questionsError } = await supabase
      .from("quiz_questions")
      .select("lesson_id")
      .in("lesson_id", lessons?.map(l => l.id) || []);

    if (questionsError) {
      throw questionsError;
    }

    // Get lessons that have quizzes
    const lessonsWithQuizzes = [...new Set(quizQuestions?.map(q => q.lesson_id) || [])];

    // Check if user passed all quizzes - skip for admin override
    if (lessonsWithQuizzes.length > 0 && !adminOverride) {
      const { data: quizAttempts, error: attemptsError } = await supabase
        .from("quiz_attempts")
        .select("lesson_id, passed")
        .eq("user_id", userId)
        .in("lesson_id", lessonsWithQuizzes)
        .eq("passed", true);

      if (attemptsError) {
        throw attemptsError;
      }

      const passedLessons = [...new Set(quizAttempts?.map(a => a.lesson_id) || [])];
      
      if (passedLessons.length < lessonsWithQuizzes.length) {
        const failedQuizzes = lessonsWithQuizzes.filter(l => !passedLessons.includes(l));
        return new Response(
          JSON.stringify({ 
            error: "Not all quizzes passed", 
            passedQuizzes: passedLessons.length,
            totalQuizzes: lessonsWithQuizzes.length,
            failedLessonIds: failedQuizzes
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else if (lessonsWithQuizzes.length > 0 && adminOverride) {
      console.log(`Admin override enabled - skipping quiz check (${lessonsWithQuizzes.length} quizzes)`);
    }

    // Check if certificate already exists
    const { data: existingCert } = await supabase
      .from("certificates")
      .select("*")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .single();

    if (existingCert) {
      return new Response(
        JSON.stringify({ 
          message: "Certificate already exists",
          certificate: existingCert
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate certificate number
    const certificateNumber = `CERT-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    // Create certificate
    const { data: certificate, error: certError } = await supabase
      .from("certificates")
      .insert({
        user_id: userId,
        course_id: courseId,
        certificate_number: certificateNumber,
        student_name: profile.full_name || profile.email || "Student",
        course_title: course.title,
        completion_date: new Date().toISOString().split('T')[0],
      })
      .select()
      .single();

    if (certError) {
      throw certError;
    }

    // Update enrollment as completed
    await supabase
      .from("enrollments")
      .update({ 
        completed_at: new Date().toISOString(),
        progress_percent: 100
      })
      .eq("id", enrollment.id);

    // Send email notification
    if (resendApiKey && profile.email) {
      try {
        const resend = new Resend(resendApiKey);
        const certificateUrl = `${supabaseUrl.replace('.supabase.co', '.lovable.app')}/certificate/${certificateNumber}`;
        const pdfUrl = `${supabaseUrl}/functions/v1/generate-certificate-pdf?certificate_number=${certificateNumber}`;
        
        console.log(`Sending certificate email to: ${profile.email}`);
        
        const emailResponse = await resend.emails.send({
          from: "Certificates <onboarding@resend.dev>",
          to: [profile.email],
          subject: `🎉 Congratulations! Your Certificate for "${course.title}" is Ready`,
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #d97706, #f59e0b); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .header h1 { color: white; margin: 0; font-size: 28px; }
                .header p { color: rgba(255,255,255,0.9); margin: 10px 0 0; }
                .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
                .certificate-box { background: linear-gradient(135deg, #fef3c7, #fff); border: 2px solid #d97706; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
                .certificate-id { font-family: monospace; background: #f3f4f6; padding: 8px 16px; border-radius: 4px; display: inline-block; }
                .btn { display: inline-block; padding: 14px 28px; background: #d97706; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 10px 5px; }
                .btn-outline { background: transparent; border: 2px solid #d97706; color: #d97706; }
                .footer { background: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; border: 1px solid #e5e7eb; border-top: none; }
                .footer p { margin: 0; color: #6b7280; font-size: 14px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🎓 Congratulations!</h1>
                  <p>You've earned a certificate</p>
                </div>
                <div class="content">
                  <p>Dear <strong>${profile.full_name || 'Student'}</strong>,</p>
                  <p>We're thrilled to congratulate you on successfully completing the course:</p>
                  
                  <div class="certificate-box">
                    <h2 style="color: #d97706; margin: 0 0 15px;">${course.title}</h2>
                    <p style="margin: 0 0 10px;">Certificate ID:</p>
                    <span class="certificate-id">${certificateNumber}</span>
                  </div>
                  
                  <p>Your dedication and hard work have paid off! This certificate recognizes your achievement and can be shared with employers, colleagues, or on your professional profiles.</p>
                  
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${certificateUrl}" class="btn">View Certificate</a>
                    <a href="${pdfUrl}" class="btn btn-outline">Download PDF</a>
                  </div>
                  
                  <p style="color: #6b7280; font-size: 14px;">Your certificate can also be verified by anyone at our verification page using the certificate ID above.</p>
                </div>
                <div class="footer">
                  <p>Keep learning and growing! 🚀</p>
                </div>
              </div>
            </body>
            </html>
          `,
        });
        
        console.log("Certificate email sent successfully:", emailResponse);
      } catch (emailError) {
        console.error("Failed to send certificate email:", emailError);
        // Don't fail the whole operation if email fails
      }
    } else {
      console.log("Email not sent: RESEND_API_KEY not configured or no email address");
    }

    return new Response(
      JSON.stringify({ 
        message: "Certificate generated successfully",
        certificate
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error generating certificate:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
