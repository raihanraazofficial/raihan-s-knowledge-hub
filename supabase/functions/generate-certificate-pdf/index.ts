import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Generate QR code as SVG
function generateQRCodeSVG(url: string, size: number = 100): string {
  // Simple QR code placeholder using a data URL approach
  // We'll use a QR code API service for reliable generation
  const encodedUrl = encodeURIComponent(url);
  return `<img src="https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodedUrl}&format=svg" width="${size}" height="${size}" alt="QR Code" />`;
}

serve(async (req) => {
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

    // Fetch certificate with course and template
    const { data: certificate, error: certError } = await supabase
      .from("certificates")
      .select(`
        *,
        courses (
          title,
          duration_hours,
          certificate_template_id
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

    // Track download
    await supabase
      .from("certificates")
      .update({ 
        download_count: (certificate.download_count || 0) + 1,
        last_downloaded_at: new Date().toISOString()
      })
      .eq("id", certificate.id);

    console.log(`Download tracked for certificate: ${certificateNumber}`);

    // Fetch template (use course's template or default)
    let template = null;
    if (certificate.courses?.certificate_template_id) {
      const { data: t } = await supabase
        .from("certificate_templates")
        .select("*")
        .eq("id", certificate.courses.certificate_template_id)
        .single();
      template = t;
    }
    
    if (!template) {
      const { data: defaultTemplate } = await supabase
        .from("certificate_templates")
        .select("*")
        .eq("is_default", true)
        .single();
      template = defaultTemplate;
    }

    // Fallback template settings
    const settings = {
      primaryColor: template?.primary_color || "#d97706",
      secondaryColor: template?.secondary_color || "#f59e0b",
      accentColor: template?.accent_color || "#fef3c7",
      textColor: template?.text_color || "#1c1917",
      borderStyle: template?.border_style || "double",
      backgroundStyle: template?.background_style || "gradient",
      logoUrl: template?.logo_url,
      signatureName: template?.signature_name || "Course Director",
      signatureTitle: template?.signature_title || "Authorized Signature",
      secondSignatureName: template?.second_signature_name,
      secondSignatureTitle: template?.second_signature_title,
      footerText: template?.footer_text,
      showQrCode: template?.show_qr_code !== false,
      showDuration: template?.show_duration !== false,
    };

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
    const verifyUrl = `${supabaseUrl.replace('.supabase.co', '.lovable.app')}/verify-certificate?id=${certificateNumber}`;

    // Generate border styles
    const getBorderStyle = () => {
      switch (settings.borderStyle) {
        case "single":
          return `border: 4px solid ${settings.primaryColor};`;
        case "double":
          return `border: 4px double ${settings.primaryColor};`;
        case "ornate":
          return `border: 6px solid ${settings.primaryColor}; border-image: repeating-linear-gradient(45deg, ${settings.primaryColor}, ${settings.primaryColor} 10px, ${settings.secondaryColor} 10px, ${settings.secondaryColor} 20px) 6;`;
        default:
          return `border: 4px solid ${settings.primaryColor};`;
      }
    };

    // Generate background styles
    const getBackgroundStyle = () => {
      switch (settings.backgroundStyle) {
        case "solid":
          return `background: #fff;`;
        case "gradient":
          return `background: linear-gradient(135deg, ${settings.accentColor} 0%, #fff 50%, ${settings.accentColor} 100%);`;
        case "radial":
          return `background: radial-gradient(circle at center, #fff 0%, ${settings.accentColor} 100%);`;
        default:
          return `background: linear-gradient(135deg, ${settings.accentColor} 0%, #fff 50%, ${settings.accentColor} 100%);`;
      }
    };

    const qrCodeHtml = settings.showQrCode 
      ? `<div class="qr-section">
           <div class="qr-code">${generateQRCodeSVG(verifyUrl, 80)}</div>
           <p class="qr-label">Scan to verify</p>
         </div>`
      : '';

    const secondSignatureHtml = settings.secondSignatureName
      ? `<div class="signature">
           <div class="signature-line">
             <p class="signature-name">${settings.secondSignatureName}</p>
           </div>
           <p class="signature-title">${settings.secondSignatureTitle || 'Authorized Signature'}</p>
         </div>`
      : `<div class="signature">
           <div class="signature-line">
             <p class="signature-name">Platform Admin</p>
           </div>
           <p class="signature-title">Authorized Signature</p>
         </div>`;

    const durationHtml = settings.showDuration && duration > 0
      ? `<div class="detail-item">
           <p class="detail-label">Duration</p>
           <p class="detail-value">${duration} Hours</p>
         </div>`
      : '';

    const logoHtml = settings.logoUrl
      ? `<img src="${settings.logoUrl}" alt="Logo" class="logo-img" />`
      : `<div class="logo-emoji">🎓</div>`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Inter:wght@400;500;600&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body { font-family: 'Inter', sans-serif; background: #fff; }
    
    .certificate {
      width: 1056px;
      height: 816px;
      padding: 40px;
      ${getBackgroundStyle()}
      position: relative;
      overflow: hidden;
    }
    
    .border-frame {
      ${getBorderStyle()}
      height: 100%;
      padding: 30px;
      position: relative;
    }
    
    .inner-border {
      border: 2px solid ${settings.secondaryColor};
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
      border: 3px solid ${settings.primaryColor};
    }
    
    .corner-tl { top: 10px; left: 10px; border-right: none; border-bottom: none; }
    .corner-tr { top: 10px; right: 10px; border-left: none; border-bottom: none; }
    .corner-bl { bottom: 10px; left: 10px; border-right: none; border-top: none; }
    .corner-br { bottom: 10px; right: 10px; border-left: none; border-top: none; }
    
    .header { text-align: center; }
    
    .logo {
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, ${settings.primaryColor}, ${settings.secondaryColor});
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      color: white;
      font-size: 36px;
      overflow: hidden;
    }
    
    .logo-img { width: 100%; height: 100%; object-fit: cover; }
    .logo-emoji { font-size: 36px; }
    
    .title {
      font-family: 'Playfair Display', serif;
      font-size: 42px;
      color: ${settings.primaryColor};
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
    
    .presents { font-size: 16px; color: #78716c; }
    
    .recipient {
      font-family: 'Playfair Display', serif;
      font-size: 48px;
      color: ${settings.textColor};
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
      color: ${settings.primaryColor};
      font-weight: 600;
    }
    
    .details {
      display: flex;
      gap: 60px;
      font-size: 14px;
      color: #57534e;
    }
    
    .detail-item { text-align: center; }
    
    .detail-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #a8a29e;
      margin-bottom: 4px;
    }
    
    .detail-value { font-weight: 600; color: ${settings.textColor}; }
    
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      width: 100%;
      padding-top: 20px;
    }
    
    .signature { text-align: center; width: 180px; }
    
    .signature-line {
      border-top: 2px solid ${settings.primaryColor};
      margin-bottom: 8px;
      padding-top: 8px;
    }
    
    .signature-name {
      font-family: 'Playfair Display', serif;
      font-size: 16px;
      font-style: italic;
    }
    
    .signature-title { font-size: 11px; color: #78716c; }
    
    .certificate-id { text-align: center; }
    
    .id-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #a8a29e;
      margin-bottom: 4px;
    }
    
    .id-value {
      font-family: monospace;
      font-size: 11px;
      color: #57534e;
      background: rgba(245, 158, 11, 0.1);
      padding: 4px 12px;
      border-radius: 4px;
    }
    
    .qr-section {
      text-align: center;
      margin-top: 8px;
    }
    
    .qr-code {
      background: white;
      padding: 4px;
      border-radius: 4px;
      display: inline-block;
    }
    
    .qr-label {
      font-size: 9px;
      color: #a8a29e;
      margin-top: 4px;
    }
    
    .footer-text {
      text-align: center;
      font-size: 10px;
      color: #a8a29e;
      margin-top: 10px;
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
          <div class="logo">${logoHtml}</div>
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
            ${durationHtml}
          </div>
        </div>
        
        <div class="footer">
          <div class="signature">
            <div class="signature-line">
              <p class="signature-name">${settings.signatureName}</p>
            </div>
            <p class="signature-title">${settings.signatureTitle}</p>
          </div>
          
          <div class="certificate-id">
            <p class="id-label">Certificate ID</p>
            <p class="id-value">${certificateNumber}</p>
            ${qrCodeHtml}
          </div>
          
          ${secondSignatureHtml}
        </div>
        
        ${settings.footerText ? `<p class="footer-text">${settings.footerText}</p>` : ''}
      </div>
    </div>
  </div>
</body>
</html>
    `;

    return new Response(html, {
      headers: { ...corsHeaders, "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (error) {
    console.error("Error generating certificate PDF:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate certificate PDF" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
