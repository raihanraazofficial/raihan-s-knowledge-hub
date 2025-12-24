import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from 'https://esm.sh/resend@2.0.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface NotificationRequest {
  userId: string;
  courseId: string;
  notificationType: 'course_completion' | 'milestone' | 'certificate_issued' | 'badge_earned' | 'progress_milestone';
  milestoneData?: {
    lessonTitle?: string;
    progressPercent?: number;
    quizScore?: number;
    badgeName?: string;
    badgeDescription?: string;
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const resendApiKey = Deno.env.get('RESEND_API_KEY')

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { userId, courseId, notificationType, milestoneData }: NotificationRequest = await req.json()

    console.log(`Processing ${notificationType} notification for user ${userId} in course ${courseId}`)

    // Get student info
    const { data: studentProfile, error: studentError } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', userId)
      .single()

    if (studentError || !studentProfile) {
      console.error('Student not found:', studentError)
      return new Response(
        JSON.stringify({ error: 'Student not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get course info with teacher
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('title, teacher_id')
      .eq('id', courseId)
      .single()

    if (courseError || !course) {
      console.error('Course not found:', courseError)
      return new Response(
        JSON.stringify({ error: 'Course not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get teacher info if exists
    let teacherEmail = null
    let teacherName = null
    if (course.teacher_id) {
      const { data: teacherProfile } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', course.teacher_id)
        .single()

      if (teacherProfile) {
        teacherEmail = teacherProfile.email
        teacherName = teacherProfile.full_name
      }
    }

    // Also get admin emails
    const { data: adminRoles } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin')

    let adminEmails: string[] = []
    if (adminRoles && adminRoles.length > 0) {
      const adminIds = adminRoles.map(r => r.user_id)
      const { data: adminProfiles } = await supabase
        .from('profiles')
        .select('email')
        .in('id', adminIds)

      adminEmails = adminProfiles?.map(p => p.email).filter(Boolean) as string[] || []
    }

    // Build email content based on notification type
    let subject = ''
    let htmlContent = ''
    let studentSubject = ''
    let studentHtmlContent = ''
    const studentName = studentProfile.full_name || 'A student'
    const studentEmail = studentProfile.email

    switch (notificationType) {
      case 'course_completion':
        subject = `🎉 ${studentName} completed "${course.title}"`
        htmlContent = `
          <h1>Course Completion Notification</h1>
          <p><strong>${studentName}</strong> has successfully completed the course <strong>"${course.title}"</strong>!</p>
          <p>This is an automated notification to keep you informed about student progress.</p>
          <hr />
          <p><small>You're receiving this because you're the instructor or admin for this course.</small></p>
        `
        // Also notify the student
        studentSubject = `🎉 Congratulations! You've completed "${course.title}"`
        studentHtmlContent = `
          <h1>Congratulations, ${studentName}!</h1>
          <p>You have successfully completed the course <strong>"${course.title}"</strong>!</p>
          <p>Your certificate is now available in your dashboard.</p>
          <p>Keep up the great work and continue your learning journey!</p>
        `
        break

      case 'milestone':
        subject = `📊 ${studentName} reached a milestone in "${course.title}"`
        htmlContent = `
          <h1>Student Milestone Achieved</h1>
          <p><strong>${studentName}</strong> has reached a milestone in <strong>"${course.title}"</strong>!</p>
          ${milestoneData?.lessonTitle ? `<p>Completed lesson: <strong>${milestoneData.lessonTitle}</strong></p>` : ''}
          ${milestoneData?.progressPercent ? `<p>Progress: <strong>${milestoneData.progressPercent}%</strong></p>` : ''}
          ${milestoneData?.quizScore !== undefined ? `<p>Quiz score: <strong>${milestoneData.quizScore}%</strong></p>` : ''}
          <hr />
          <p><small>You're receiving this because you're the instructor or admin for this course.</small></p>
        `
        break

      case 'progress_milestone':
        const progressPercent = milestoneData?.progressPercent || 0
        subject = `📈 ${studentName} is ${progressPercent}% through "${course.title}"`
        htmlContent = `
          <h1>Progress Milestone Reached</h1>
          <p><strong>${studentName}</strong> has completed <strong>${progressPercent}%</strong> of <strong>"${course.title}"</strong>!</p>
          <p>Keep an eye on this student's progress.</p>
          <hr />
          <p><small>You're receiving this because you're the instructor or admin for this course.</small></p>
        `
        // Notify student about their progress
        studentSubject = `🎯 Great progress! You're ${progressPercent}% through "${course.title}"`
        studentHtmlContent = `
          <h1>Amazing Progress, ${studentName}!</h1>
          <p>You've completed <strong>${progressPercent}%</strong> of <strong>"${course.title}"</strong>!</p>
          <p>${progressPercent === 50 ? "You're halfway there! Keep up the momentum!" : progressPercent === 75 ? "Almost there! Just a bit more to go!" : "Great job on your progress!"}</p>
          <p>Log in to continue your learning journey.</p>
        `
        break

      case 'certificate_issued':
        subject = `🏆 Certificate issued to ${studentName} for "${course.title}"`
        htmlContent = `
          <h1>Certificate Issued</h1>
          <p>A certificate has been issued to <strong>${studentName}</strong> for completing <strong>"${course.title}"</strong>!</p>
          <p>The student can now download and share their certificate.</p>
          <hr />
          <p><small>You're receiving this because you're the instructor or admin for this course.</small></p>
        `
        break

      case 'badge_earned':
        const badgeName = milestoneData?.badgeName || 'Achievement'
        subject = `🏅 ${studentName} earned the "${badgeName}" badge in "${course.title}"`
        htmlContent = `
          <h1>Badge Earned!</h1>
          <p><strong>${studentName}</strong> has earned the <strong>"${badgeName}"</strong> badge!</p>
          ${milestoneData?.badgeDescription ? `<p>${milestoneData.badgeDescription}</p>` : ''}
          <hr />
          <p><small>You're receiving this because you're the instructor or admin for this course.</small></p>
        `
        // Notify student
        studentSubject = `🏅 You earned a new badge: "${badgeName}"!`
        studentHtmlContent = `
          <h1>Congratulations, ${studentName}!</h1>
          <p>You've earned the <strong>"${badgeName}"</strong> badge!</p>
          ${milestoneData?.badgeDescription ? `<p>${milestoneData.badgeDescription}</p>` : ''}
          <p>Check your profile to see all your achievements.</p>
        `
        break
    }

    // Send emails if Resend is configured
    if (resendApiKey) {
      const resend = new Resend(resendApiKey)
      const recipients: string[] = []

      if (teacherEmail) recipients.push(teacherEmail)
      recipients.push(...adminEmails)

      // Remove duplicates
      const uniqueRecipients = [...new Set(recipients)].filter(Boolean)

      // Send to teacher/admins
      if (uniqueRecipients.length > 0) {
        console.log(`Sending notification to teachers/admins: ${uniqueRecipients.join(', ')}`)

        const emailResponse = await resend.emails.send({
          from: 'Course Notifications <administrator@raihanraaz.me>',
          to: uniqueRecipients,
          subject,
          html: htmlContent,
        })

        console.log('Teacher/admin email sent:', emailResponse)
      }

      // Send to student if applicable
      if (studentEmail && studentHtmlContent) {
        console.log(`Sending notification to student: ${studentEmail}`)

        const studentEmailResponse = await resend.emails.send({
          from: 'Course Notifications <administrator@raihanraaz.me>',
          to: [studentEmail],
          subject: studentSubject,
          html: studentHtmlContent,
        })

        console.log('Student email sent:', studentEmailResponse)
      }
    } else {
      console.log('RESEND_API_KEY not configured, skipping email notification')
    }

    // Log the notification
    console.log(`Notification processed: ${notificationType} for ${studentName} in ${course.title}`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Notification sent for ${notificationType}`,
        recipients: teacherEmail ? [teacherEmail, ...adminEmails] : adminEmails
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error sending notification:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
