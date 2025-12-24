import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";
import QRCode from "https://esm.sh/qrcode@1.5.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Helper function to fetch and embed image
async function embedImage(pdfDoc: any, imageUrl: string): Promise<any> {
  try {
    console.log(`Fetching image from: ${imageUrl}`);
    const response = await fetch(imageUrl);
    if (!response.ok) {
      console.error(`Failed to fetch image: ${response.status}`);
      return null;
    }
    const imageBytes = await response.arrayBuffer();
    const uint8Array = new Uint8Array(imageBytes);
    
    // Check if PNG or JPG
    if (uint8Array[0] === 0x89 && uint8Array[1] === 0x50) {
      return await pdfDoc.embedPng(uint8Array);
    } else if (uint8Array[0] === 0xFF && uint8Array[1] === 0xD8) {
      return await pdfDoc.embedJpg(uint8Array);
    }
    console.error("Unsupported image format");
    return null;
  } catch (error) {
    console.error("Error embedding image:", error);
    return null;
  }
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

    // Get signature URLs
    const founderSignatureUrl = certificate.courses?.founder_signature_url;
    const teacherSignatureUrl = certificate.courses?.teacher_signature_url;

    console.log("Founder signature URL:", founderSignatureUrl);
    console.log("Teacher signature URL:", teacherSignatureUrl);

    // Create PDF document (A4 landscape: 842 x 595 points)
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]);
    const { width, height } = page.getSize();

    // Load fonts
    const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Embed signature images if available
    let founderSignatureImage = null;
    let teacherSignatureImage = null;
    
    if (founderSignatureUrl) {
      founderSignatureImage = await embedImage(pdfDoc, founderSignatureUrl);
    }
    if (teacherSignatureUrl) {
      teacherSignatureImage = await embedImage(pdfDoc, teacherSignatureUrl);
    }

    // Colors - Professional blue theme matching the web design
    const primaryColor = rgb(0.13, 0.35, 0.55); // Deep blue #215a8c
    const accentColor = rgb(0.20, 0.45, 0.65); // Lighter blue
    const textColor = rgb(0.11, 0.10, 0.09);
    const grayColor = rgb(0.47, 0.45, 0.42);
    const goldColor = rgb(0.72, 0.53, 0.04); // For accents

    // Background - Cream/off-white like the web version
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(0.99, 0.98, 0.96),
    });

    // Outer border margin
    const margin = 20;
    
    // Outer decorative border - thick
    page.drawRectangle({
      x: margin,
      y: margin,
      width: width - 2 * margin,
      height: height - 2 * margin,
      borderColor: primaryColor,
      borderWidth: 6,
    });

    // Second border - thin
    page.drawRectangle({
      x: margin + 10,
      y: margin + 10,
      width: width - 2 * (margin + 10),
      height: height - 2 * (margin + 10),
      borderColor: accentColor,
      borderWidth: 1,
    });

    // Inner decorative border
    page.drawRectangle({
      x: margin + 15,
      y: margin + 15,
      width: width - 2 * (margin + 15),
      height: height - 2 * (margin + 15),
      borderColor: primaryColor,
      borderWidth: 2,
    });

    // Corner decorations - ornate L-shapes with circles
    const cornerOffset = 25;
    const cornerLength = 40;
    const cornerPositions = [
      // Top-left
      { x: margin + cornerOffset, y: height - margin - cornerOffset, dx: 1, dy: -1 },
      // Top-right
      { x: width - margin - cornerOffset, y: height - margin - cornerOffset, dx: -1, dy: -1 },
      // Bottom-left
      { x: margin + cornerOffset, y: margin + cornerOffset, dx: 1, dy: 1 },
      // Bottom-right
      { x: width - margin - cornerOffset, y: margin + cornerOffset, dx: -1, dy: 1 },
    ];

    cornerPositions.forEach(corner => {
      // Horizontal line
      page.drawLine({
        start: { x: corner.x, y: corner.y },
        end: { x: corner.x + (cornerLength * corner.dx), y: corner.y },
        thickness: 3,
        color: primaryColor,
      });
      // Vertical line
      page.drawLine({
        start: { x: corner.x, y: corner.y },
        end: { x: corner.x, y: corner.y + (cornerLength * corner.dy) },
        thickness: 3,
        color: primaryColor,
      });
      // Circle at corner
      page.drawCircle({
        x: corner.x,
        y: corner.y,
        size: 5,
        color: primaryColor,
      });
    });

    // Academy name at top
    const logoY = height - 70;
    const academyName = "RR Academy";
    const academyNameWidth = timesRoman.widthOfTextAtSize(academyName, 20);
    page.drawText(academyName, {
      x: (width - academyNameWidth) / 2,
      y: logoY,
      size: 20,
      font: timesRoman,
      color: primaryColor,
    });

    // Decorative lines under academy name
    const headerLineWidth = 180;
    page.drawLine({
      start: { x: (width - headerLineWidth) / 2, y: logoY - 12 },
      end: { x: (width + headerLineWidth) / 2, y: logoY - 12 },
      thickness: 1,
      color: accentColor,
    });

    // Title - "CERTIFICATE"
    const titleText = "CERTIFICATE";
    const titleSize = 48;
    const titleWidth = timesRoman.widthOfTextAtSize(titleText, titleSize);
    page.drawText(titleText, {
      x: (width - titleWidth) / 2,
      y: height - 130,
      size: titleSize,
      font: timesRoman,
      color: primaryColor,
    });

    // Subtitle - "OF COMPLETION"
    const subtitleText = "OF COMPLETION";
    const subtitleSize = 18;
    const subtitleWidth = helveticaBold.widthOfTextAtSize(subtitleText, subtitleSize);
    page.drawText(subtitleText, {
      x: (width - subtitleWidth) / 2,
      y: height - 155,
      size: subtitleSize,
      font: helveticaBold,
      color: accentColor,
    });

    // Decorative divider with diamond
    const dividerY = height - 175;
    page.drawLine({
      start: { x: width / 2 - 100, y: dividerY },
      end: { x: width / 2 - 15, y: dividerY },
      thickness: 1,
      color: primaryColor,
    });
    // Diamond shape in center
    const diamondSize = 5;
    page.drawLine({
      start: { x: width / 2 - diamondSize, y: dividerY },
      end: { x: width / 2, y: dividerY + diamondSize },
      thickness: 1,
      color: primaryColor,
    });
    page.drawLine({
      start: { x: width / 2, y: dividerY + diamondSize },
      end: { x: width / 2 + diamondSize, y: dividerY },
      thickness: 1,
      color: primaryColor,
    });
    page.drawLine({
      start: { x: width / 2 + diamondSize, y: dividerY },
      end: { x: width / 2, y: dividerY - diamondSize },
      thickness: 1,
      color: primaryColor,
    });
    page.drawLine({
      start: { x: width / 2, y: dividerY - diamondSize },
      end: { x: width / 2 - diamondSize, y: dividerY },
      thickness: 1,
      color: primaryColor,
    });
    page.drawLine({
      start: { x: width / 2 + 15, y: dividerY },
      end: { x: width / 2 + 100, y: dividerY },
      thickness: 1,
      color: primaryColor,
    });

    // "This Certificate is Proudly Presented to"
    const certifyText = "This Certificate is Proudly Presented to";
    const certifySize = 12;
    const certifyWidth = timesItalic.widthOfTextAtSize(certifyText, certifySize);
    page.drawText(certifyText, {
      x: (width - certifyWidth) / 2,
      y: height - 210,
      size: certifySize,
      font: timesItalic,
      color: grayColor,
    });

    // Recipient name - Large italic with gold/brown color
    const nameSize = 36;
    const nameWidth = timesItalic.widthOfTextAtSize(profileName, nameSize);
    page.drawText(profileName, {
      x: (width - nameWidth) / 2,
      y: height - 255,
      size: nameSize,
      font: timesItalic,
      color: goldColor,
    });

    // Decorative line under name
    const nameLineWidth = Math.min(nameWidth + 80, 450);
    page.drawLine({
      start: { x: (width - nameLineWidth) / 2, y: height - 270 },
      end: { x: (width + nameLineWidth) / 2, y: height - 270 },
      thickness: 1,
      color: accentColor,
    });

    // "For successfully completing"
    const completedText = "For successfully completing";
    const completedSize = 11;
    const completedWidth = helvetica.widthOfTextAtSize(completedText, completedSize);
    page.drawText(completedText, {
      x: (width - completedWidth) / 2,
      y: height - 300,
      size: completedSize,
      font: helvetica,
      color: grayColor,
    });

    // Course name
    const courseSize = 20;
    const courseWidth = timesRoman.widthOfTextAtSize(courseName, courseSize);
    page.drawText(courseName, {
      x: (width - courseWidth) / 2,
      y: height - 325,
      size: courseSize,
      font: timesRoman,
      color: textColor,
    });

    // Date of Issue
    const dateText = `Date of Issue: ${issueDate}`;
    const dateSize = 10;
    const dateWidth = helvetica.widthOfTextAtSize(dateText, dateSize);
    page.drawText(dateText, {
      x: (width - dateWidth) / 2,
      y: height - 350,
      size: dateSize,
      font: helvetica,
      color: grayColor,
    });

    // Certificate ID - Centered, before signatures
    const certIdY = height - 385;
    const certIdLabel = "Certificate ID";
    const certIdLabelWidth = helvetica.widthOfTextAtSize(certIdLabel, 9);
    page.drawText(certIdLabel, {
      x: (width - certIdLabelWidth) / 2,
      y: certIdY + 12,
      size: 9,
      font: helvetica,
      color: grayColor,
    });
    const certIdWidth = helveticaBold.widthOfTextAtSize(certificateNumber, 11);
    page.drawText(certificateNumber, {
      x: (width - certIdWidth) / 2,
      y: certIdY,
      size: 11,
      font: helveticaBold,
      color: primaryColor,
    });

    // Horizontal divider before signatures
    const sigDividerY = certIdY - 25;
    page.drawLine({
      start: { x: margin + 50, y: sigDividerY },
      end: { x: width - margin - 50, y: sigDividerY },
      thickness: 1,
      color: primaryColor,
    });

    // Signature section - moved up
    const signatureY = 110;
    const signatureLineWidth = 160;
    const leftSignatureX = width / 2 - 200;
    const rightSignatureX = width / 2 + 40;

    // Draw signature images if available
    const signatureImgHeight = 40;
    const signatureImgWidth = 100;

    // Left signature - Founder
    if (founderSignatureImage) {
      const imgDims = founderSignatureImage.scale(signatureImgWidth / founderSignatureImage.width);
      const imgHeight = Math.min(imgDims.height, signatureImgHeight);
      const imgWidth = (imgHeight / imgDims.height) * imgDims.width;
      page.drawImage(founderSignatureImage, {
        x: leftSignatureX + (signatureLineWidth - imgWidth) / 2,
        y: signatureY + 8,
        width: imgWidth,
        height: imgHeight,
      });
    }

    page.drawLine({
      start: { x: leftSignatureX, y: signatureY },
      end: { x: leftSignatureX + signatureLineWidth, y: signatureY },
      thickness: 1.5,
      color: primaryColor,
    });
    
    const founderName = "Raihan Uddin";
    const founderNameWidth = timesItalic.widthOfTextAtSize(founderName, 12);
    page.drawText(founderName, {
      x: leftSignatureX + (signatureLineWidth - founderNameWidth) / 2,
      y: signatureY - 14,
      size: 12,
      font: timesItalic,
      color: textColor,
    });
    
    const founderTitle = "Founder & Lead Instructor";
    const founderTitleWidth = helvetica.widthOfTextAtSize(founderTitle, 8);
    page.drawText(founderTitle, {
      x: leftSignatureX + (signatureLineWidth - founderTitleWidth) / 2,
      y: signatureY - 26,
      size: 8,
      font: helvetica,
      color: primaryColor,
    });

    const founderOrg = "RR Academy";
    const founderOrgWidth = helvetica.widthOfTextAtSize(founderOrg, 7);
    page.drawText(founderOrg, {
      x: leftSignatureX + (signatureLineWidth - founderOrgWidth) / 2,
      y: signatureY - 37,
      size: 7,
      font: helvetica,
      color: grayColor,
    });

    // Right signature - Course Teacher
    if (teacherSignatureImage) {
      const imgDims = teacherSignatureImage.scale(signatureImgWidth / teacherSignatureImage.width);
      const imgHeight = Math.min(imgDims.height, signatureImgHeight);
      const imgWidth = (imgHeight / imgDims.height) * imgDims.width;
      page.drawImage(teacherSignatureImage, {
        x: rightSignatureX + (signatureLineWidth - imgWidth) / 2,
        y: signatureY + 8,
        width: imgWidth,
        height: imgHeight,
      });
    }

    page.drawLine({
      start: { x: rightSignatureX, y: signatureY },
      end: { x: rightSignatureX + signatureLineWidth, y: signatureY },
      thickness: 1.5,
      color: primaryColor,
    });

    const teacherNameWidth = timesItalic.widthOfTextAtSize(teacherName, 12);
    page.drawText(teacherName, {
      x: rightSignatureX + (signatureLineWidth - teacherNameWidth) / 2,
      y: signatureY - 14,
      size: 12,
      font: timesItalic,
      color: textColor,
    });
    
    const teacherTitle = "Course Teacher";
    const teacherTitleWidth = helvetica.widthOfTextAtSize(teacherTitle, 8);
    page.drawText(teacherTitle, {
      x: rightSignatureX + (signatureLineWidth - teacherTitleWidth) / 2,
      y: signatureY - 26,
      size: 8,
      font: helvetica,
      color: primaryColor,
    });

    const teacherOrg = "RR Academy";
    const teacherOrgWidth = helvetica.widthOfTextAtSize(teacherOrg, 7);
    page.drawText(teacherOrg, {
      x: rightSignatureX + (signatureLineWidth - teacherOrgWidth) / 2,
      y: signatureY - 37,
      size: 7,
      font: helvetica,
      color: grayColor,
    });

    // Generate QR Code for verification
    const verifyUrl = `https://www.raihanraaz.me/verify-certificate?id=${certificateNumber}`;
    try {
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 80,
        margin: 1,
        color: { dark: '#215a8c', light: '#ffffff' }
      });
      
      // Convert data URL to bytes
      const qrBase64 = qrDataUrl.split(',')[1];
      const qrBytes = Uint8Array.from(atob(qrBase64), c => c.charCodeAt(0));
      const qrImage = await pdfDoc.embedPng(qrBytes);
      
      // Draw QR code centered below signatures
      const qrSize = 60;
      page.drawImage(qrImage, {
        x: (width - qrSize) / 2,
        y: signatureY - 85,
        width: qrSize,
        height: qrSize,
      });
      
      // Add "Scan to Verify" text below QR code
      const scanText = "Scan to Verify";
      const scanWidth = helvetica.widthOfTextAtSize(scanText, 7);
      page.drawText(scanText, {
        x: (width - scanWidth) / 2,
        y: signatureY - 95,
        size: 7,
        font: helvetica,
        color: grayColor,
      });
    } catch (qrError) {
      console.error("Error generating QR code:", qrError);
      // Fallback to text URL if QR generation fails
      const verifyText = `Verify: ${verifyUrl}`;
      const verifyWidth = helvetica.widthOfTextAtSize(verifyText, 8);
      page.drawText(verifyText, {
        x: (width - verifyWidth) / 2,
        y: signatureY - 55,
        size: 8,
        font: helvetica,
        color: accentColor,
      });
    }

    // Bottom decorative divider
    page.drawLine({
      start: { x: margin + 50, y: margin + 25 },
      end: { x: width - margin - 50, y: margin + 25 },
      thickness: 1,
      color: primaryColor,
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