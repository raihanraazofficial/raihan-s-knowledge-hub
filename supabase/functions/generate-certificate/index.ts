import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CertificateRequest {
  userId: string;
  courseId: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { userId, courseId }: CertificateRequest = await req.json();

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

    // Check enrollment status
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("*")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .eq("status", "active")
      .single();

    if (enrollmentError || !enrollment) {
      return new Response(
        JSON.stringify({ error: "No active enrollment found" }),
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

    // Check if user passed all quizzes
    if (lessonsWithQuizzes.length > 0) {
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
