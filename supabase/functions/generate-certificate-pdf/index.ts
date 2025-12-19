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

    const courseName = certificate.course_title || certificate.courses?.title || "Course";
    const issueDate = new Date(certificate.issued_at || certificate.completion_date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const duration = certificate.courses?.duration_hours || 0;
    const signatureName = template?.signature_name || "Course Director";
    const signatureTitle = template?.signature_title || "Authorized Signature";

    // Create PDF document (landscape A4)
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]); // A4 landscape
    const { width, height } = page.getSize();

    // Load fonts
    const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Colors
    const primaryColor = rgb(0.85, 0.47, 0.02); // Amber/gold
    const textColor = rgb(0.11, 0.10, 0.09);
    const grayColor = rgb(0.47, 0.45, 0.42);
    const lightGray = rgb(0.85, 0.85, 0.85);

    // Background - cream/off-white gradient effect with subtle pattern
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(0.99, 0.98, 0.96),
    });

    // Decorative border
    const borderWidth = 4;
    const margin = 30;
    
    // Outer border
    page.drawRectangle({
      x: margin,
      y: margin,
      width: width - 2 * margin,
      height: height - 2 * margin,
      borderColor: primaryColor,
      borderWidth: borderWidth,
    });

    // Inner decorative border
    page.drawRectangle({
      x: margin + 15,
      y: margin + 15,
      width: width - 2 * (margin + 15),
      height: height - 2 * (margin + 15),
      borderColor: rgb(0.96, 0.62, 0.04),
      borderWidth: 1,
    });

    // Corner decorations
    const cornerSize = 40;
    const corners = [
      { x: margin + 8, y: height - margin - cornerSize - 8 },
      { x: width - margin - cornerSize - 8, y: height - margin - cornerSize - 8 },
      { x: margin + 8, y: margin + 8 },
      { x: width - margin - cornerSize - 8, y: margin + 8 },
    ];

    corners.forEach(corner => {
      page.drawRectangle({
        x: corner.x,
        y: corner.y,
        width: cornerSize,
        height: cornerSize,
        borderColor: primaryColor,
        borderWidth: 2,
      });
    });

    // Title - "CERTIFICATE"
    const titleText = "CERTIFICATE";
    const titleSize = 48;
    const titleWidth = timesRoman.widthOfTextAtSize(titleText, titleSize);
    page.drawText(titleText, {
      x: (width - titleWidth) / 2,
      y: height - 120,
      size: titleSize,
      font: timesRoman,
      color: primaryColor,
    });

    // Subtitle - "of Completion"
    const subtitleText = "of Completion";
    const subtitleSize = 22;
    const subtitleWidth = timesItalic.widthOfTextAtSize(subtitleText, subtitleSize);
    page.drawText(subtitleText, {
      x: (width - subtitleWidth) / 2,
      y: height - 150,
      size: subtitleSize,
      font: timesItalic,
      color: grayColor,
    });

    // "This is to certify that"
    const certifyText = "This is to certify that";
    const certifySize = 14;
    const certifyWidth = helvetica.widthOfTextAtSize(certifyText, certifySize);
    page.drawText(certifyText, {
      x: (width - certifyWidth) / 2,
      y: height - 200,
      size: certifySize,
      font: helvetica,
      color: grayColor,
    });

    // Recipient name
    const nameSize = 42;
    const nameWidth = timesRoman.widthOfTextAtSize(profileName, nameSize);
    page.drawText(profileName, {
      x: (width - nameWidth) / 2,
      y: height - 255,
      size: nameSize,
      font: timesRoman,
      color: textColor,
    });

    // Decorative line under name
    const lineWidth = 300;
    page.drawLine({
      start: { x: (width - lineWidth) / 2, y: height - 270 },
      end: { x: (width + lineWidth) / 2, y: height - 270 },
      thickness: 1,
      color: primaryColor,
    });

    // "has successfully completed"
    const completedText = "has successfully completed all requirements and demonstrated proficiency in";
    const completedSize = 12;
    const completedWidth = helvetica.widthOfTextAtSize(completedText, completedSize);
    page.drawText(completedText, {
      x: (width - completedWidth) / 2,
      y: height - 305,
      size: completedSize,
      font: helvetica,
      color: grayColor,
    });

    // Course name
    const courseSize = 28;
    const courseWidth = timesRoman.widthOfTextAtSize(courseName, courseSize);
    page.drawText(courseName, {
      x: (width - courseWidth) / 2,
      y: height - 350,
      size: courseSize,
      font: timesRoman,
      color: primaryColor,
    });

    // Date and Duration info
    const dateLabel = "Date Issued";
    const durationLabel = "Duration";
    const infoY = height - 410;
    const labelSize = 10;
    const valueSize = 12;

    // Date section
    const dateLabelWidth = helvetica.widthOfTextAtSize(dateLabel, labelSize);
    page.drawText(dateLabel, {
      x: width / 2 - 120 - dateLabelWidth / 2,
      y: infoY + 15,
      size: labelSize,
      font: helvetica,
      color: grayColor,
    });
    const dateValueWidth = helveticaBold.widthOfTextAtSize(issueDate, valueSize);
    page.drawText(issueDate, {
      x: width / 2 - 120 - dateValueWidth / 2,
      y: infoY,
      size: valueSize,
      font: helveticaBold,
      color: textColor,
    });

    // Duration section
    if (duration > 0) {
      const durationLabelWidth = helvetica.widthOfTextAtSize(durationLabel, labelSize);
      page.drawText(durationLabel, {
        x: width / 2 + 120 - durationLabelWidth / 2,
        y: infoY + 15,
        size: labelSize,
        font: helvetica,
        color: grayColor,
      });
      const durationValue = `${duration} Hours`;
      const durationValueWidth = helveticaBold.widthOfTextAtSize(durationValue, valueSize);
      page.drawText(durationValue, {
        x: width / 2 + 120 - durationValueWidth / 2,
        y: infoY,
        size: valueSize,
        font: helveticaBold,
        color: textColor,
      });
    }

    // Signature section
    const signatureY = 100;
    const signatureLineWidth = 180;

    // Left signature
    page.drawLine({
      start: { x: width / 2 - 250, y: signatureY },
      end: { x: width / 2 - 250 + signatureLineWidth, y: signatureY },
      thickness: 1,
      color: primaryColor,
    });
    const sigNameWidth = timesItalic.widthOfTextAtSize(signatureName, 14);
    page.drawText(signatureName, {
      x: width / 2 - 250 + (signatureLineWidth - sigNameWidth) / 2,
      y: signatureY + 10,
      size: 14,
      font: timesItalic,
      color: textColor,
    });
    const sigTitleWidth = helvetica.widthOfTextAtSize(signatureTitle, 10);
    page.drawText(signatureTitle, {
      x: width / 2 - 250 + (signatureLineWidth - sigTitleWidth) / 2,
      y: signatureY - 15,
      size: 10,
      font: helvetica,
      color: grayColor,
    });

    // Certificate ID (center bottom)
    const certIdLabel = "Certificate ID";
    const certIdLabelWidth = helvetica.widthOfTextAtSize(certIdLabel, 9);
    page.drawText(certIdLabel, {
      x: (width - certIdLabelWidth) / 2,
      y: signatureY + 25,
      size: 9,
      font: helvetica,
      color: grayColor,
    });
    const certIdWidth = helveticaBold.widthOfTextAtSize(certificateNumber, 11);
    page.drawText(certificateNumber, {
      x: (width - certIdWidth) / 2,
      y: signatureY + 10,
      size: 11,
      font: helveticaBold,
      color: textColor,
    });

    // Verification URL
    const verifyUrl = `Verify at: ${supabaseUrl.replace('.supabase.co', '.lovable.app')}/verify-certificate?id=${certificateNumber}`;
    const verifyWidth = helvetica.widthOfTextAtSize(verifyUrl, 8);
    page.drawText(verifyUrl, {
      x: (width - verifyWidth) / 2,
      y: signatureY - 10,
      size: 8,
      font: helvetica,
      color: grayColor,
    });

    // Right signature
    const secondSignatureName = template?.second_signature_name || "Platform Admin";
    const secondSignatureTitle = template?.second_signature_title || "Authorized Signature";
    
    page.drawLine({
      start: { x: width / 2 + 70, y: signatureY },
      end: { x: width / 2 + 70 + signatureLineWidth, y: signatureY },
      thickness: 1,
      color: primaryColor,
    });
    const sig2NameWidth = timesItalic.widthOfTextAtSize(secondSignatureName, 14);
    page.drawText(secondSignatureName, {
      x: width / 2 + 70 + (signatureLineWidth - sig2NameWidth) / 2,
      y: signatureY + 10,
      size: 14,
      font: timesItalic,
      color: textColor,
    });
    const sig2TitleWidth = helvetica.widthOfTextAtSize(secondSignatureTitle, 10);
    page.drawText(secondSignatureTitle, {
      x: width / 2 + 70 + (signatureLineWidth - sig2TitleWidth) / 2,
      y: signatureY - 15,
      size: 10,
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
