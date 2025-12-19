import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ReportRequest {
  studentId: string;
  courseId: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Verify user is teacher/admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabase.auth.getUser(token)

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if user is teacher or admin
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .in('role', ['teacher', 'admin'])

    if (!roles || roles.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - teacher or admin role required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { studentId, courseId }: ReportRequest = await req.json()

    console.log(`Generating report for student ${studentId} in course ${courseId}`)

    // Get student profile
    const { data: student } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', studentId)
      .single()

    // Get course info
    const { data: course } = await supabase
      .from('courses')
      .select('title, duration_hours')
      .eq('id', courseId)
      .single()

    // Get enrollment info
    const { data: enrollment } = await supabase
      .from('enrollments')
      .select('*')
      .eq('user_id', studentId)
      .eq('course_id', courseId)
      .single()

    // Get lessons for the course
    const { data: lessons } = await supabase
      .from('course_lessons')
      .select('id, title, order_index')
      .eq('course_id', courseId)
      .order('order_index')

    // Get lesson progress
    const lessonIds = lessons?.map(l => l.id) || []
    const { data: progress } = await supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', studentId)
      .in('lesson_id', lessonIds)

    // Get quiz attempts
    const { data: quizAttempts } = await supabase
      .from('quiz_attempts')
      .select('*')
      .eq('user_id', studentId)
      .in('lesson_id', lessonIds)
      .order('created_at')

    // Get certificate if exists
    const { data: certificate } = await supabase
      .from('certificates')
      .select('*')
      .eq('user_id', studentId)
      .eq('course_id', courseId)
      .maybeSingle()

    // Build progress map
    const progressMap = new Map(progress?.map(p => [p.lesson_id, p]) || [])

    // Build quiz map (latest attempt per lesson)
    const quizMap = new Map<string, any>()
    quizAttempts?.forEach(attempt => {
      const existing = quizMap.get(attempt.lesson_id)
      if (!existing || new Date(attempt.created_at) > new Date(existing.created_at)) {
        quizMap.set(attempt.lesson_id, attempt)
      }
    })

    // Calculate statistics
    const completedLessons = progress?.filter(p => p.completed).length || 0
    const totalLessons = lessons?.length || 0
    const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    const quizzesTaken = quizAttempts?.length || 0
    const quizzesPassed = quizAttempts?.filter(q => q.passed).length || 0
    const avgQuizScore = quizAttempts && quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.score, 0) / quizAttempts.length)
      : 0

    // Build lesson details
    const lessonDetails = lessons?.map(lesson => {
      const lessonProgress = progressMap.get(lesson.id)
      const quizAttempt = quizMap.get(lesson.id)
      
      return {
        title: lesson.title,
        orderIndex: lesson.order_index,
        completed: lessonProgress?.completed || false,
        completedAt: lessonProgress?.completed_at,
        watchedSeconds: lessonProgress?.watched_seconds || 0,
        quizTaken: !!quizAttempt,
        quizScore: quizAttempt?.score,
        quizPassed: quizAttempt?.passed,
      }
    }) || []

    // Generate HTML report
    const reportHtml = generateReportHtml({
      studentName: student?.full_name || 'Unknown Student',
      studentEmail: student?.email || '',
      courseTitle: course?.title || 'Unknown Course',
      courseDuration: course?.duration_hours || 0,
      enrolledAt: enrollment?.enrolled_at,
      completedAt: enrollment?.completed_at,
      status: enrollment?.status,
      overallProgress,
      completedLessons,
      totalLessons,
      quizzesTaken,
      quizzesPassed,
      avgQuizScore,
      certificate,
      lessonDetails,
      generatedAt: new Date().toISOString(),
    })

    return new Response(
      JSON.stringify({ 
        success: true,
        reportHtml,
        data: {
          student: student?.full_name,
          course: course?.title,
          progress: overallProgress,
          completedLessons,
          totalLessons,
          quizzesTaken,
          quizzesPassed,
          avgQuizScore,
          hasCertificate: !!certificate,
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error generating report:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function generateReportHtml(data: {
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  courseDuration: number;
  enrolledAt: string | null;
  completedAt: string | null;
  status: string | null;
  overallProgress: number;
  completedLessons: number;
  totalLessons: number;
  quizzesTaken: number;
  quizzesPassed: number;
  avgQuizScore: number;
  certificate: any;
  lessonDetails: any[];
  generatedAt: string;
}) {
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const lessonRows = data.lessonDetails.map((lesson, index) => `
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${lesson.title}</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">
        ${lesson.completed ? '✅' : '❌'}
      </td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">
        ${lesson.quizTaken ? `${lesson.quizScore}% ${lesson.quizPassed ? '✅' : '❌'}` : '-'}
      </td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">
        ${lesson.completedAt ? formatDate(lesson.completedAt) : '-'}
      </td>
    </tr>
  `).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Student Progress Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
        h1 { color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px; }
        h2 { color: #1e40af; margin-top: 30px; }
        .header { display: flex; justify-content: space-between; margin-bottom: 30px; }
        .info-box { background: #f3f4f6; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; }
        .stat-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; text-align: center; }
        .stat-value { font-size: 28px; font-weight: bold; }
        .stat-label { font-size: 12px; opacity: 0.9; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th { background: #2563eb; color: white; padding: 10px; text-align: left; }
        tr:nth-child(even) { background: #f9fafb; }
        .progress-bar { width: 100%; height: 20px; background: #e5e7eb; border-radius: 10px; overflow: hidden; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, #10b981 0%, #059669 100%); }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
        .certificate-badge { display: inline-block; background: #fbbf24; color: #78350f; padding: 5px 15px; border-radius: 20px; font-weight: bold; }
        @media print {
          body { margin: 20px; }
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1>📊 Student Progress Report</h1>
          <p>Course: <strong>${data.courseTitle}</strong></p>
        </div>
        <div style="text-align: right;">
          <p>Generated: ${formatDate(data.generatedAt)}</p>
        </div>
      </div>

      <div class="info-box">
        <h3 style="margin-top: 0;">Student Information</h3>
        <p><strong>Name:</strong> ${data.studentName}</p>
        <p><strong>Email:</strong> ${data.studentEmail}</p>
        <p><strong>Enrolled:</strong> ${formatDate(data.enrolledAt)}</p>
        <p><strong>Status:</strong> ${data.status || 'N/A'} ${data.certificate ? '<span class="certificate-badge">🏆 Certified</span>' : ''}</p>
        ${data.completedAt ? `<p><strong>Completed:</strong> ${formatDate(data.completedAt)}</p>` : ''}
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${data.overallProgress}%</div>
          <div class="stat-label">Overall Progress</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${data.completedLessons}/${data.totalLessons}</div>
          <div class="stat-label">Lessons Completed</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${data.quizzesPassed}/${data.quizzesTaken}</div>
          <div class="stat-label">Quizzes Passed</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${data.avgQuizScore}%</div>
          <div class="stat-label">Average Score</div>
        </div>
      </div>

      <h2>Progress Overview</h2>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${data.overallProgress}%;"></div>
      </div>
      <p style="text-align: center; margin-top: 5px;">${data.overallProgress}% Complete</p>

      <h2>Lesson Details</h2>
      <table>
        <thead>
          <tr>
            <th style="width: 50px;">#</th>
            <th>Lesson Title</th>
            <th style="width: 80px; text-align: center;">Completed</th>
            <th style="width: 100px; text-align: center;">Quiz Score</th>
            <th style="width: 120px; text-align: center;">Date</th>
          </tr>
        </thead>
        <tbody>
          ${lessonRows}
        </tbody>
      </table>

      ${data.certificate ? `
        <h2>Certificate Information</h2>
        <div class="info-box">
          <p><strong>Certificate Number:</strong> ${data.certificate.certificate_number}</p>
          <p><strong>Issued:</strong> ${formatDate(data.certificate.issued_at)}</p>
          <p><strong>Downloads:</strong> ${data.certificate.download_count || 0}</p>
        </div>
      ` : ''}

      <div class="footer">
        <p>This report was automatically generated on ${formatDate(data.generatedAt)}.</p>
        <p>For questions, please contact your course instructor.</p>
      </div>
    </body>
    </html>
  `
}
