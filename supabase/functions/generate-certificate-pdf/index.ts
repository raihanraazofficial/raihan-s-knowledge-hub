import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

    // Fetch certificate with course, template, and signatures
    const { data: certificate, error: certError } = await supabase
      .from("certificates")
      .select(`
        *,
        courses (
          title,
          duration_hours,
          certificate_template_id,
          teacher_id,
          founder_signature_url,
          teacher_signature_url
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

    // Get profile name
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

    // Get teacher name
    let teacherName = "Course Instructor";
    if (certificate.courses?.teacher_id) {
      const { data: teacherProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", certificate.courses.teacher_id)
        .single();
      if (teacherProfile?.full_name) {
        teacherName = teacherProfile.full_name;
      }
    }

    const courseName = certificate.course_title || certificate.courses?.title || "Course";
    const issueDate = new Date(certificate.issued_at || certificate.completion_date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const duration = certificate.courses?.duration_hours || 0;

    // Create PDF document (A4 landscape: 842 x 595 points)
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]);
    const { width, height } = page.getSize();

    // Load fonts
    const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Colors - Professional blue theme matching the web design
    const primaryColor = rgb(0.13, 0.35, 0.55); // Deep blue
    const accentColor = rgb(0.20, 0.45, 0.65); // Lighter blue
    const textColor = rgb(0.11, 0.10, 0.09);
    const grayColor = rgb(0.47, 0.45, 0.42);
    const lightBlue = rgb(0.90, 0.94, 0.98);

    // Background - Light blue gradient effect
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(0.96, 0.98, 1.0),
    });

    // Outer border margin
    const margin = 25;
    
    // Decorative outer border with pattern effect
    page.drawRectangle({
      x: margin,
      y: margin,
      width: width - 2 * margin,
      height: height - 2 * margin,
      borderColor: primaryColor,
      borderWidth: 4,
    });

    // Second border
    page.drawRectangle({
      x: margin + 8,
      y: margin + 8,
      width: width - 2 * (margin + 8),
      height: height - 2 * (margin + 8),
      borderColor: accentColor,
      borderWidth: 2,
    });

    // Inner decorative border (double line effect)
    page.drawRectangle({
      x: margin + 15,
      y: margin + 15,
      width: width - 2 * (margin + 15),
      height: height - 2 * (margin + 15),
      borderColor: primaryColor,
      borderWidth: 1,
    });

    // Corner decorations - L-shaped ornaments
    const cornerSize = 35;
    const corners = [
      { x: margin + 20, y: height - margin - cornerSize - 20, rotation: 0 },
      { x: width - margin - 20, y: height - margin - 20, rotation: 90 },
      { x: margin + 20, y: margin + 20, rotation: 270 },
      { x: width - margin - cornerSize - 20, y: margin + 20, rotation: 180 },
    ];

    // Draw corner L-shapes
    corners.forEach(corner => {
      page.drawLine({
        start: { x: corner.x, y: corner.y },
        end: { x: corner.x + cornerSize, y: corner.y },
        thickness: 3,
        color: primaryColor,
      });
      page.drawLine({
        start: { x: corner.x, y: corner.y },
        end: { x: corner.x, y: corner.y + cornerSize },
        thickness: 3,
        color: primaryColor,
      });
    });

    // Academy name and logo area
    const logoY = height - 80;
    const academyName = "Raihan Raaz Academy";
    const academyNameWidth = timesRoman.widthOfTextAtSize(academyName, 18);
    page.drawText(academyName, {
      x: (width - academyNameWidth) / 2,
      y: logoY,
      size: 18,
      font: timesRoman,
      color: primaryColor,
    });

    // Tagline
    const tagline = "Inspiring Excellence";
    const taglineWidth = timesItalic.widthOfTextAtSize(tagline, 10);
    page.drawText(tagline, {
      x: (width - taglineWidth) / 2,
      y: logoY - 15,
      size: 10,
      font: timesItalic,
      color: grayColor,
    });

    // Decorative line under academy name
    const headerLineWidth = 150;
    page.drawLine({
      start: { x: (width - headerLineWidth) / 2, y: logoY - 25 },
      end: { x: (width + headerLineWidth) / 2, y: logoY - 25 },
      thickness: 1,
      color: accentColor,
    });

    // Title - "CERTIFICATE"
    const titleText = "CERTIFICATE";
    const titleSize = 52;
    const titleWidth = timesRoman.widthOfTextAtSize(titleText, titleSize);
    page.drawText(titleText, {
      x: (width - titleWidth) / 2,
      y: height - 150,
      size: titleSize,
      font: timesRoman,
      color: primaryColor,
    });

    // Subtitle - "of Completion"
    const subtitleText = "OF COMPLETION";
    const subtitleSize = 20;
    const subtitleWidth = helveticaBold.widthOfTextAtSize(subtitleText, subtitleSize);
    page.drawText(subtitleText, {
      x: (width - subtitleWidth) / 2,
      y: height - 178,
      size: subtitleSize,
      font: helveticaBold,
      color: accentColor,
    });

    // Decorative divider
    const dividerY = height - 195;
    page.drawLine({
      start: { x: width / 2 - 80, y: dividerY },
      end: { x: width / 2 - 20, y: dividerY },
      thickness: 1,
      color: primaryColor,
    });
    page.drawCircle({
      x: width / 2,
      y: dividerY,
      size: 4,
      color: primaryColor,
    });
    page.drawLine({
      start: { x: width / 2 + 20, y: dividerY },
      end: { x: width / 2 + 80, y: dividerY },
      thickness: 1,
      color: primaryColor,
    });

    // "This Certificate is Proudly Presented to"
    const certifyText = "This Certificate is Proudly Presented to";
    const certifySize = 13;
    const certifyWidth = timesItalic.widthOfTextAtSize(certifyText, certifySize);
    page.drawText(certifyText, {
      x: (width - certifyWidth) / 2,
      y: height - 230,
      size: certifySize,
      font: timesItalic,
      color: grayColor,
    });

    // Recipient name - Large italic
    const nameSize = 38;
    const nameWidth = timesItalic.widthOfTextAtSize(profileName, nameSize);
    page.drawText(profileName, {
      x: (width - nameWidth) / 2,
      y: height - 275,
      size: nameSize,
      font: timesItalic,
      color: primaryColor,
    });

    // Decorative line under name
    const nameLineWidth = Math.min(nameWidth + 60, 400);
    page.drawLine({
      start: { x: (width - nameLineWidth) / 2, y: height - 290 },
      end: { x: (width + nameLineWidth) / 2, y: height - 290 },
      thickness: 1,
      color: accentColor,
    });

    // "For successfully completing"
    const completedText = "For successfully completing";
    const completedSize = 12;
    const completedWidth = helvetica.widthOfTextAtSize(completedText, completedSize);
    page.drawText(completedText, {
      x: (width - completedWidth) / 2,
      y: height - 320,
      size: completedSize,
      font: helvetica,
      color: grayColor,
    });

    // Course name
    const courseSize = 22;
    const courseWidth = timesRoman.widthOfTextAtSize(courseName, courseSize);
    page.drawText(courseName, {
      x: (width - courseWidth) / 2,
      y: height - 350,
      size: courseSize,
      font: timesRoman,
      color: textColor,
    });

    // Date of Issue
    const dateText = `Date of Issue: ${issueDate}`;
    const dateSize = 11;
    const dateWidth = helvetica.widthOfTextAtSize(dateText, dateSize);
    page.drawText(dateText, {
      x: (width - dateWidth) / 2,
      y: height - 375,
      size: dateSize,
      font: helvetica,
      color: grayColor,
    });

    // Certificate ID - Centered, before signatures
    const certIdY = height - 410;
    const certIdLabel = "Certificate ID";
    const certIdLabelWidth = helvetica.widthOfTextAtSize(certIdLabel, 9);
    page.drawText(certIdLabel, {
      x: (width - certIdLabelWidth) / 2,
      y: certIdY + 12,
      size: 9,
      font: helvetica,
      color: grayColor,
    });
    const certIdWidth = helveticaBold.widthOfTextAtSize(certificateNumber, 12);
    page.drawText(certificateNumber, {
      x: (width - certIdWidth) / 2,
      y: certIdY,
      size: 12,
      font: helveticaBold,
      color: primaryColor,
    });

    // Divider before signatures
    page.drawLine({
      start: { x: width / 2 - 200, y: certIdY - 20 },
      end: { x: width / 2 + 200, y: certIdY - 20 },
      thickness: 0.5,
      color: accentColor,
    });

    // Signature section
    const signatureY = 90;
    const signatureLineWidth = 160;
    const leftSignatureX = width / 2 - 200;
    const rightSignatureX = width / 2 + 40;

    // Left signature - Founder
    page.drawLine({
      start: { x: leftSignatureX, y: signatureY },
      end: { x: leftSignatureX + signatureLineWidth, y: signatureY },
      thickness: 1,
      color: primaryColor,
    });
    
    const founderName = "Raihan Uddin";
    const founderNameWidth = timesItalic.widthOfTextAtSize(founderName, 13);
    page.drawText(founderName, {
      x: leftSignatureX + (signatureLineWidth - founderNameWidth) / 2,
      y: signatureY - 15,
      size: 13,
      font: timesItalic,
      color: textColor,
    });
    
    const founderTitle = "Founder & Lead Instructor";
    const founderTitleWidth = helvetica.widthOfTextAtSize(founderTitle, 9);
    page.drawText(founderTitle, {
      x: leftSignatureX + (signatureLineWidth - founderTitleWidth) / 2,
      y: signatureY - 28,
      size: 9,
      font: helvetica,
      color: primaryColor,
    });

    const founderOrg = "Raihan Raaz Academy";
    const founderOrgWidth = helvetica.widthOfTextAtSize(founderOrg, 8);
    page.drawText(founderOrg, {
      x: leftSignatureX + (signatureLineWidth - founderOrgWidth) / 2,
      y: signatureY - 40,
      size: 8,
      font: helvetica,
      color: grayColor,
    });

    // Right signature - Course Teacher
    page.drawLine({
      start: { x: rightSignatureX, y: signatureY },
      end: { x: rightSignatureX + signatureLineWidth, y: signatureY },
      thickness: 1,
      color: primaryColor,
    });

    const teacherNameWidth = timesItalic.widthOfTextAtSize(teacherName, 13);
    page.drawText(teacherName, {
      x: rightSignatureX + (signatureLineWidth - teacherNameWidth) / 2,
      y: signatureY - 15,
      size: 13,
      font: timesItalic,
      color: textColor,
    });
    
    const teacherTitle = "Course Teacher";
    const teacherTitleWidth = helvetica.widthOfTextAtSize(teacherTitle, 9);
    page.drawText(teacherTitle, {
      x: rightSignatureX + (signatureLineWidth - teacherTitleWidth) / 2,
      y: signatureY - 28,
      size: 9,
      font: helvetica,
      color: primaryColor,
    });

    const teacherOrg = "Raihan Raaz Academy";
    const teacherOrgWidth = helvetica.widthOfTextAtSize(teacherOrg, 8);
    page.drawText(teacherOrg, {
      x: rightSignatureX + (signatureLineWidth - teacherOrgWidth) / 2,
      y: signatureY - 40,
      size: 8,
      font: helvetica,
      color: grayColor,
    });

    // Verification URL at bottom
    const verifyUrl = `Verify: ${supabaseUrl.replace('.supabase.co', '.lovable.app')}/verify-certificate?id=${certificateNumber}`;
    const verifyWidth = helvetica.widthOfTextAtSize(verifyUrl, 7);
    page.drawText(verifyUrl, {
      x: (width - verifyWidth) / 2,
      y: margin + 8,
      size: 7,
      font: helvetica,
      color: grayColor,
    });

    // Generate PDF bytes
    const pdfBytes = await pdfDoc.save();

    console.log(`PDF generated successfully for certificate: ${certificateNumber}`);

    // Convert to ArrayBuffer for Response
    const arrayBuffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    ) as ArrayBuffer;

    return new Response(arrayBuffer, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="certificate-${certificateNumber}.pdf"`,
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