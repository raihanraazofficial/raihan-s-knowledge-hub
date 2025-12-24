import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from 'https://esm.sh/resend@2.0.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface NotificationRequest {
  coInstructorId: string;
  courseId: string;
  courseName: string;
  action: 'added' | 'removed';
  permissionLevel?: string;
  addedByName?: string;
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

    const { coInstructorId, courseId, courseName, action, permissionLevel, addedByName }: NotificationRequest = await req.json()

    console.log(`Processing co-instructor ${action} notification for user ${coInstructorId} in course ${courseId}`)

    // Get co-instructor profile
    const { data: coInstructorProfile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', coInstructorId)
      .single()

    if (profileError || !coInstructorProfile) {
      console.error('Co-instructor not found:', profileError)
      return new Response(
        JSON.stringify({ error: 'Co-instructor not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const coInstructorName = coInstructorProfile.full_name || 'Instructor'
    const coInstructorEmail = coInstructorProfile.email

    if (!coInstructorEmail) {
      console.log('No email for co-instructor, skipping notification')
      return new Response(
        JSON.stringify({ success: true, message: 'No email to notify' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Build email content based on action
    let subject = ''
    let htmlContent = ''
    
    const permissionDescriptions: Record<string, string> = {
      'view_only': 'View Only - You can view course content and student progress',
      'can_edit': 'Can Edit - You can view and edit lessons and course content',
      'full_access': 'Full Access - You have full editing access including certificates and enrollments'
    }

    if (action === 'added') {
      subject = `🎓 You've been added as a co-instructor for "${courseName}"`
      htmlContent = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #d97706;">Welcome to the Teaching Team!</h1>
          <p>Hi ${coInstructorName},</p>
          <p>Great news! ${addedByName || 'A course administrator'} has added you as a co-instructor for the course:</p>
          <div style="background: #fef3c7; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <h2 style="margin: 0; color: #92400e;">${courseName}</h2>
          </div>
          ${permissionLevel ? `
            <p><strong>Your Permission Level:</strong></p>
            <p style="background: #f3f4f6; padding: 12px; border-radius: 6px;">
              ${permissionDescriptions[permissionLevel] || permissionLevel}
            </p>
          ` : ''}
          <p>You can now access the course through your teacher dashboard.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
          <p style="color: #6b7280; font-size: 14px;">This is an automated notification from the course management system.</p>
        </div>
      `
    } else {
      subject = `Course Update: You've been removed from "${courseName}"`
      htmlContent = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #6b7280;">Course Assignment Update</h1>
          <p>Hi ${coInstructorName},</p>
          <p>This is to inform you that you have been removed as a co-instructor from the course:</p>
          <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <h2 style="margin: 0; color: #374151;">${courseName}</h2>
          </div>
          <p>If you believe this was done in error, please contact the course administrator.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
          <p style="color: #6b7280; font-size: 14px;">This is an automated notification from the course management system.</p>
        </div>
      `
    }

    // Send email if Resend is configured
    if (resendApiKey) {
      const resend = new Resend(resendApiKey)

      console.log(`Sending ${action} notification to: ${coInstructorEmail}`)

      const emailResponse = await resend.emails.send({
        from: 'Course Notifications <administrator@raihanraaz.me>',
        to: [coInstructorEmail],
        subject,
        html: htmlContent,
      })

      console.log('Email sent:', emailResponse)

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: `Notification sent to ${coInstructorEmail}`,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } else {
      console.log('RESEND_API_KEY not configured, skipping email notification')
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Email not sent - RESEND_API_KEY not configured',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    console.error('Error sending notification:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})