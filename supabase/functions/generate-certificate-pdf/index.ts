import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const certificateNumber = url.searchParams.get("certificate_number");

    if (!certificateNumber) {
      return new Response(
        JSON.stringify({ error: "Certificate number is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Generating PDF for certificate: ${certificateNumber}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch certificate data
    const { data: certificate, error: certError } = await supabase
      .from("certificates")
      .select(`
        *,
        courses (
          title,
          duration_hours
        )
      `)
      .eq("certificate_number", certificateNumber)
      .single();

    if (certError || !certificate) {
      console.error("Certificate not found:", certError);
      return new Response(
        JSON.stringify({ error: "Certificate not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch profile
    let profileName = certificate.student_name || "Student";
    if (certificate.user_id && !certificate.student_name) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", certificate.user_id)
        .single();
      if (profile?.full_name) {
        profileName = profile.full_name;
      }
    }

    const courseName = certificate.course_title || certificate.courses?.title || "Course";
    const issueDate = new Date(certificate.issued_at || certificate.completion_date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const duration = certificate.courses?.duration_hours || 0;

    // Generate HTML for PDF
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Inter:wght@400;500;600&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Inter', sans-serif;
      background: #fff;
    }
    
    .certificate {
      width: 1056px;
      height: 816px;
      padding: 40px;
      background: linear-gradient(135deg, #fef3c7 0%, #fff 50%, #fef3c7 100%);
      position: relative;
      overflow: hidden;
    }
    
    .border-frame {
      border: 4px solid #d97706;
      height: 100%;
      padding: 30px;
      position: relative;
    }
    
    .inner-border {
      border: 2px solid #f59e0b;
      height: 100%;
      padding: 40px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
    }
    
    .corner {
      position: absolute;
      width: 60px;
      height: 60px;
      border: 3px solid #d97706;
    }
    
    .corner-tl { top: 10px; left: 10px; border-right: none; border-bottom: none; }
    .corner-tr { top: 10px; right: 10px; border-left: none; border-bottom: none; }
    .corner-bl { bottom: 10px; left: 10px; border-right: none; border-top: none; }
    .corner-br { bottom: 10px; right: 10px; border-left: none; border-top: none; }
    
    .header {
      text-align: center;
    }
    
    .logo {
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, #d97706, #f59e0b);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      color: white;
      font-size: 36px;
    }
    
    .title {
      font-family: 'Playfair Display', serif;
      font-size: 42px;
      color: #92400e;
      letter-spacing: 4px;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    
    .subtitle {
      font-size: 14px;
      color: #78716c;
      letter-spacing: 6px;
      text-transform: uppercase;
    }
    
    .content {
      text-align: center;
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 20px;
    }
    
    .presents {
      font-size: 16px;
      color: #78716c;
    }
    
    .recipient {
      font-family: 'Playfair Display', serif;
      font-size: 48px;
      color: #1c1917;
      font-weight: 700;
    }
    
    .achievement {
      font-size: 16px;
      color: #57534e;
      max-width: 500px;
      line-height: 1.6;
    }
    
    .course-name {
      font-family: 'Playfair Display', serif;
      font-size: 28px;
      color: #d97706;
      font-weight: 600;
    }
    
    .details {
      display: flex;
      gap: 60px;
      font-size: 14px;
      color: #57534e;
    }
    
    .detail-item {
      text-align: center;
    }
    
    .detail-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #a8a29e;
      margin-bottom: 4px;
    }
    
    .detail-value {
      font-weight: 600;
      color: #1c1917;
    }
    
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      width: 100%;
      padding-top: 20px;
    }
    
    .signature {
      text-align: center;
      width: 200px;
    }
    
    .signature-line {
      border-top: 2px solid #d97706;
      margin-bottom: 8px;
      padding-top: 8px;
    }
    
    .signature-name {
      font-family: 'Playfair Display', serif;
      font-size: 18px;
      font-style: italic;
    }
    
    .signature-title {
      font-size: 12px;
      color: #78716c;
    }
    
    .certificate-id {
      text-align: center;
    }
    
    .id-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #a8a29e;
      margin-bottom: 4px;
    }
    
    .id-value {
      font-family: monospace;
      font-size: 12px;
      color: #57534e;
      background: rgba(245, 158, 11, 0.1);
      padding: 4px 12px;
      border-radius: 4px;
    }
    
    .verify-text {
      font-size: 10px;
      color: #a8a29e;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="border-frame">
      <div class="corner corner-tl"></div>
      <div class="corner corner-tr"></div>
      <div class="corner corner-bl"></div>
      <div class="corner corner-br"></div>
      
      <div class="inner-border">
        <div class="header">
          <div class="logo">🎓</div>
          <h1 class="title">Certificate</h1>
          <p class="subtitle">of Completion</p>
        </div>
        
        <div class="content">
          <p class="presents">This is to certify that</p>
          <h2 class="recipient">${profileName}</h2>
          <p class="achievement">has successfully completed all requirements and demonstrated proficiency in</p>
          <h3 class="course-name">${courseName}</h3>
          
          <div class="details">
            <div class="detail-item">
              <p class="detail-label">Date Issued</p>
              <p class="detail-value">${issueDate}</p>
            </div>
            ${duration > 0 ? `
            <div class="detail-item">
              <p class="detail-label">Duration</p>
              <p class="detail-value">${duration} Hours</p>
            </div>
            ` : ''}
          </div>
        </div>
        
        <div class="footer">
          <div class="signature">
            <div class="signature-line">
              <p class="signature-name">Course Director</p>
            </div>
            <p class="signature-title">Authorized Signature</p>
          </div>
          
          <div class="certificate-id">
            <p class="id-label">Certificate ID</p>
            <p class="id-value">${certificateNumber}</p>
            <p class="verify-text">Verify at /verify-certificate</p>
          </div>
          
          <div class="signature">
            <div class="signature-line">
              <p class="signature-name">Platform Admin</p>
            </div>
            <p class="signature-title">Authorized Signature</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
    `;

    // Return HTML that can be printed to PDF
    // The frontend will use window.print() or a PDF library
    return new Response(html, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  } catch (error) {
    console.error("Error generating certificate PDF:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate certificate PDF" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
