import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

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

// Generate QR code using external API (more reliable in Deno)
async function generateQRCodeImage(url: string, pdfDoc: any): Promise<any> {
  try {
    console.log(`Generating QR code for: ${url}`);
    // Use QR code API that returns PNG directly
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(url)}&bgcolor=ffffff&color=215a8c&format=png`;
    
    const response = await fetch(qrApiUrl);
    if (!response.ok) {
      console.error(`Failed to generate QR code: ${response.status}`);
      return null;
    }
    
    const imageBytes = await response.arrayBuffer();
    const uint8Array = new Uint8Array(imageBytes);
    
    // Embed as PNG
    const qrImage = await pdfDoc.embedPng(uint8Array);
    console.log("QR code generated successfully");
    return qrImage;
  } catch (error) {
    console.error("Error generating QR code:", error);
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

    // Fetch certificate template
    let template = null;
    if (certificate.courses?.certificate_template_id) {
      const { data: templateData } = await supabase
        .from("certificate_templates")
        .select("*")
        .eq("id", certificate.courses.certificate_template_id)
        .single();
      template = templateData;
    } else {
      // Get default template
      const { data: defaultTemplate } = await supabase
        .from("certificate_templates")
        .select("*")
        .eq("is_default", true)
        .single();
      template = defaultTemplate;
    }

    console.log("Using template:", template?.name || "default hardcoded");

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

    // Embed logo if template has one
    let logoImage = null;
    if (template?.logo_url) {
      logoImage = await embedImage(pdfDoc, template.logo_url);
    }

    // Helper function to parse hex color to RGB
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (result) {
        return rgb(
          parseInt(result[1], 16) / 255,
          parseInt(result[2], 16) / 255,
          parseInt(result[3], 16) / 255
        );
      }
      return rgb(0.70, 0.51, 0.16); // Default gold
    };

    // Colors from template or defaults
    const primaryColor = template?.primary_color || '#d97706';
    const secondaryColor = template?.secondary_color || '#f59e0b';
    const accentColor = template?.accent_color || '#fef3c7';
    const templateTextColor = template?.text_color || '#1c1917';

    const goldColor = hexToRgb(primaryColor);
    const lightGoldColor = hexToRgb(secondaryColor);
    const primaryBlue = rgb(0.13, 0.35, 0.55); // Deep blue #215a8c
    const textColor = hexToRgb(templateTextColor);
    const grayColor = rgb(0.45, 0.42, 0.40);
    const darkGoldColor = rgb(goldColor.red * 0.8, goldColor.green * 0.8, goldColor.blue * 0.8);

    // Parse accent color for background
    const bgColor = hexToRgb(accentColor);

    // Background - Use template accent color
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(
        0.95 + bgColor.red * 0.04,
        0.93 + bgColor.green * 0.04,
        0.89 + bgColor.blue * 0.04
      ),
    });

    // Outer border margin
    const margin = 20;
    
    // Outer decorative border - thick gold
    page.drawRectangle({
      x: margin,
      y: margin,
      width: width - 2 * margin,
      height: height - 2 * margin,
      borderColor: goldColor,
      borderWidth: 8,
    });

    // Second border - thin gold
    page.drawRectangle({
      x: margin + 12,
      y: margin + 12,
      width: width - 2 * (margin + 12),
      height: height - 2 * (margin + 12),
      borderColor: lightGoldColor,
      borderWidth: 1.5,
    });

    // Inner decorative border - double line effect
    page.drawRectangle({
      x: margin + 18,
      y: margin + 18,
      width: width - 2 * (margin + 18),
      height: height - 2 * (margin + 18),
      borderColor: goldColor,
      borderWidth: 3,
    });

    // Corner decorations - ornate gold corners
    const cornerOffset = 28;
    const cornerLength = 55;
    const cornerPositions = [
      { x: margin + cornerOffset, y: height - margin - cornerOffset, dx: 1, dy: -1 },
      { x: width - margin - cornerOffset, y: height - margin - cornerOffset, dx: -1, dy: -1 },
      { x: margin + cornerOffset, y: margin + cornerOffset, dx: 1, dy: 1 },
      { x: width - margin - cornerOffset, y: margin + cornerOffset, dx: -1, dy: 1 },
    ];

    cornerPositions.forEach(corner => {
      // Thick L-shape
      page.drawLine({
        start: { x: corner.x, y: corner.y },
        end: { x: corner.x + (cornerLength * corner.dx), y: corner.y },
        thickness: 4,
        color: goldColor,
      });
      page.drawLine({
        start: { x: corner.x, y: corner.y },
        end: { x: corner.x, y: corner.y + (cornerLength * corner.dy) },
        thickness: 4,
        color: goldColor,
      });
      // Outer corner circle
      page.drawCircle({
        x: corner.x,
        y: corner.y,
        size: 8,
        color: goldColor,
      });
      // Inner corner circle
      page.drawCircle({
        x: corner.x,
        y: corner.y,
        size: 4,
        color: rgb(0.99, 0.97, 0.93),
      });
      // End circles on lines
      page.drawCircle({
        x: corner.x + (cornerLength * corner.dx * 0.7),
        y: corner.y,
        size: 3,
        color: goldColor,
      });
      page.drawCircle({
        x: corner.x,
        y: corner.y + (cornerLength * corner.dy * 0.7),
        size: 3,
        color: goldColor,
      });
    });

    // ============ RR ACADEMY - Top Header ============
    const logoY = height - 65;
    
    // Draw logo if available
    if (logoImage) {
      const logoSize = 50;
      const logoWidth = logoSize;
      const logoHeight = (logoImage.height / logoImage.width) * logoSize;
      page.drawImage(logoImage, {
        x: (width - logoWidth) / 2,
        y: logoY - 15,
        width: logoWidth,
        height: logoHeight,
      });
    }
    
    const academyName = "RR ACADEMY";
    const academyNameWidth = timesRoman.widthOfTextAtSize(academyName, 28);
    const academyNameY = logoImage ? logoY - 70 : logoY;
    page.drawText(academyName, {
      x: (width - academyNameWidth) / 2,
      y: academyNameY,
      size: 28,
      font: timesRoman,
      color: goldColor,
    });

    // Tagline under academy name
    const tagline = "Excellence in Education";
    const taglineWidth = timesItalic.widthOfTextAtSize(tagline, 11);
    page.drawText(tagline, {
      x: (width - taglineWidth) / 2,
      y: academyNameY - 18,
      size: 11,
      font: timesItalic,
      color: darkGoldColor,
    });

    // Decorative line under header
    const headerLineWidth = 200;
    page.drawLine({
      start: { x: (width - headerLineWidth) / 2, y: logoY - 30 },
      end: { x: (width + headerLineWidth) / 2, y: logoY - 30 },
      thickness: 1.5,
      color: lightGoldColor,
    });
    // Center diamond
    page.drawCircle({
      x: width / 2,
      y: logoY - 30,
      size: 4,
      color: goldColor,
    });

    // ============ CERTIFICATE Title ============
    const titleText = "CERTIFICATE";
    const titleSize = 54;
    const titleWidth = timesRoman.widthOfTextAtSize(titleText, titleSize);
    page.drawText(titleText, {
      x: (width - titleWidth) / 2,
      y: height - 140,
      size: titleSize,
      font: timesRoman,
      color: goldColor,
    });

    // Subtitle - "OF COMPLETION"
    const subtitleText = "OF COMPLETION";
    const subtitleSize = 20;
    const subtitleWidth = helveticaBold.widthOfTextAtSize(subtitleText, subtitleSize);
    page.drawText(subtitleText, {
      x: (width - subtitleWidth) / 2,
      y: height - 168,
      size: subtitleSize,
      font: helveticaBold,
      color: darkGoldColor,
    });

    // Decorative scroll divider
    const dividerY = height - 190;
    // Left scroll line
    page.drawLine({
      start: { x: width / 2 - 120, y: dividerY },
      end: { x: width / 2 - 20, y: dividerY },
      thickness: 1.5,
      color: goldColor,
    });
    // Center ornament - diamond with dots
    page.drawCircle({ x: width / 2 - 10, y: dividerY, size: 2.5, color: goldColor });
    page.drawCircle({ x: width / 2, y: dividerY + 5, size: 3.5, color: goldColor });
    page.drawCircle({ x: width / 2, y: dividerY - 5, size: 3.5, color: goldColor });
    page.drawCircle({ x: width / 2 + 10, y: dividerY, size: 2.5, color: goldColor });
    // Right scroll line
    page.drawLine({
      start: { x: width / 2 + 20, y: dividerY },
      end: { x: width / 2 + 120, y: dividerY },
      thickness: 1.5,
      color: goldColor,
    });

    // "This Certificate is Proudly Presented to"
    const certifyText = "This Certificate is Proudly Presented to";
    const certifySize = 13;
    const certifyWidth = timesItalic.widthOfTextAtSize(certifyText, certifySize);
    page.drawText(certifyText, {
      x: (width - certifyWidth) / 2,
      y: height - 225,
      size: certifySize,
      font: timesItalic,
      color: grayColor,
    });

    // ============ Recipient Name - Large Elegant ============
    const nameSize = 42;
    const nameWidth = timesItalic.widthOfTextAtSize(profileName, nameSize);
    page.drawText(profileName, {
      x: (width - nameWidth) / 2,
      y: height - 275,
      size: nameSize,
      font: timesItalic,
      color: goldColor,
    });

    // Decorative line under name
    const nameLineWidth = Math.min(nameWidth + 100, 500);
    page.drawLine({
      start: { x: (width - nameLineWidth) / 2, y: height - 292 },
      end: { x: (width + nameLineWidth) / 2, y: height - 292 },
      thickness: 2,
      color: lightGoldColor,
    });
    // Small circles at line ends
    page.drawCircle({ x: (width - nameLineWidth) / 2, y: height - 292, size: 3, color: goldColor });
    page.drawCircle({ x: (width + nameLineWidth) / 2, y: height - 292, size: 3, color: goldColor });

    // "For successfully completing"
    const completedText = "For successfully completing the course";
    const completedSize = 12;
    const completedWidth = helvetica.widthOfTextAtSize(completedText, completedSize);
    page.drawText(completedText, {
      x: (width - completedWidth) / 2,
      y: height - 325,
      size: completedSize,
      font: helvetica,
      color: grayColor,
    });

    // ============ Course Name ============
    const courseSize = 22;
    const courseDisplayName = `"${courseName}"`;
    const courseWidth = timesRoman.widthOfTextAtSize(courseDisplayName, courseSize);
    page.drawText(courseDisplayName, {
      x: (width - courseWidth) / 2,
      y: height - 355,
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
      y: height - 385,
      size: dateSize,
      font: helvetica,
      color: grayColor,
    });

    // ============ Certificate ID Box ============
    const certIdY = height - 420;
    // Background box
    page.drawRectangle({
      x: width / 2 - 100,
      y: certIdY - 8,
      width: 200,
      height: 32,
      color: rgb(0.98, 0.95, 0.88),
      borderColor: lightGoldColor,
      borderWidth: 1,
    });
    
    const certIdLabel = "Certificate ID";
    const certIdLabelWidth = helvetica.widthOfTextAtSize(certIdLabel, 8);
    page.drawText(certIdLabel, {
      x: (width - certIdLabelWidth) / 2,
      y: certIdY + 12,
      size: 8,
      font: helvetica,
      color: grayColor,
    });
    const certIdWidth = helveticaBold.widthOfTextAtSize(certificateNumber, 12);
    page.drawText(certificateNumber, {
      x: (width - certIdWidth) / 2,
      y: certIdY - 2,
      size: 12,
      font: helveticaBold,
      color: primaryBlue,
    });

    // Horizontal divider before signatures - moved higher
    const sigDividerY = certIdY - 18;
    page.drawLine({
      start: { x: margin + 60, y: sigDividerY },
      end: { x: width - margin - 60, y: sigDividerY },
      thickness: 1.5,
      color: lightGoldColor,
    });

    // ============ Signature Section with QR Code ============
    const signatureY = 90;
    const signatureLineWidth = 150;
    const leftSignatureX = margin + 80;
    const rightSignatureX = width / 2 - 75;
    const qrSectionX = width - margin - 160;

    const signatureImgHeight = 40;
    const signatureImgWidth = 100;

    // Left signature - Founder
    // Signature image first (at top)
    if (founderSignatureImage) {
      const imgDims = founderSignatureImage.scale(signatureImgWidth / founderSignatureImage.width);
      const imgHeight = Math.min(imgDims.height, signatureImgHeight);
      const imgWidth = (imgHeight / imgDims.height) * imgDims.width;
      page.drawImage(founderSignatureImage, {
        x: leftSignatureX + (signatureLineWidth - imgWidth) / 2,
        y: signatureY + 15,
        width: imgWidth,
        height: imgHeight,
      });
    }

    // Draw line BELOW signature, ABOVE name
    page.drawLine({
      start: { x: leftSignatureX, y: signatureY + 8 },
      end: { x: leftSignatureX + signatureLineWidth, y: signatureY + 8 },
      thickness: 2,
      color: goldColor,
    });
    
    // Founder Name
    const founderName = "Raihan Uddin";
    const founderNameWidth = timesItalic.widthOfTextAtSize(founderName, 12);
    page.drawText(founderName, {
      x: leftSignatureX + (signatureLineWidth - founderNameWidth) / 2,
      y: signatureY - 6,
      size: 12,
      font: timesItalic,
      color: textColor,
    });
    
    const founderTitle = "Founder & Lead Instructor";
    const founderTitleWidth = helvetica.widthOfTextAtSize(founderTitle, 9);
    page.drawText(founderTitle, {
      x: leftSignatureX + (signatureLineWidth - founderTitleWidth) / 2,
      y: signatureY - 20,
      size: 9,
      font: helvetica,
      color: goldColor,
    });

    const founderOrg = "RR Academy";
    const founderOrgWidth = helvetica.widthOfTextAtSize(founderOrg, 8);
    page.drawText(founderOrg, {
      x: leftSignatureX + (signatureLineWidth - founderOrgWidth) / 2,
      y: signatureY - 32,
      size: 8,
      font: helvetica,
      color: grayColor,
    });

    // Right signature - Course Teacher
    // Signature image first (at top)
    if (teacherSignatureImage) {
      const imgDims = teacherSignatureImage.scale(signatureImgWidth / teacherSignatureImage.width);
      const imgHeight = Math.min(imgDims.height, signatureImgHeight);
      const imgWidth = (imgHeight / imgDims.height) * imgDims.width;
      page.drawImage(teacherSignatureImage, {
        x: rightSignatureX + (signatureLineWidth - imgWidth) / 2,
        y: signatureY + 15,
        width: imgWidth,
        height: imgHeight,
      });
    }

    // Draw line BELOW signature, ABOVE name
    page.drawLine({
      start: { x: rightSignatureX, y: signatureY + 8 },
      end: { x: rightSignatureX + signatureLineWidth, y: signatureY + 8 },
      thickness: 2,
      color: goldColor,
    });

    // Teacher Name
    const teacherNameWidth = timesItalic.widthOfTextAtSize(teacherName, 12);
    page.drawText(teacherName, {
      x: rightSignatureX + (signatureLineWidth - teacherNameWidth) / 2,
      y: signatureY - 6,
      size: 12,
      font: timesItalic,
      color: textColor,
    });
    
    const teacherTitle = "Course Teacher";
    const teacherTitleWidth = helvetica.widthOfTextAtSize(teacherTitle, 9);
    page.drawText(teacherTitle, {
      x: rightSignatureX + (signatureLineWidth - teacherTitleWidth) / 2,
      y: signatureY - 20,
      size: 9,
      font: helvetica,
      color: goldColor,
    });

    const teacherOrg = "RR Academy";
    const teacherOrgWidth = helvetica.widthOfTextAtSize(teacherOrg, 8);
    page.drawText(teacherOrg, {
      x: rightSignatureX + (signatureLineWidth - teacherOrgWidth) / 2,
      y: signatureY - 32,
      size: 8,
      font: helvetica,
      color: grayColor,
    });

    // ============ QR Code - Right side next to signatures ============
    const verifyUrl = `https://www.raihanraaz.me/verify-certificate?id=${certificateNumber}`;
    const qrImage = await generateQRCodeImage(verifyUrl, pdfDoc);
    
    if (qrImage) {
      const qrSize = 70;
      const qrX = qrSectionX + 20;
      const qrY = signatureY - 5;
      
      // White background for QR
      page.drawRectangle({
        x: qrX - 5,
        y: qrY - 5,
        width: qrSize + 10,
        height: qrSize + 10,
        color: rgb(1, 1, 1),
        borderColor: lightGoldColor,
        borderWidth: 1,
      });
      
      page.drawImage(qrImage, {
        x: qrX,
        y: qrY,
        width: qrSize,
        height: qrSize,
      });
      
      // "Scan to Verify" text
      const scanText = "Scan to Verify";
      const scanWidth = helvetica.widthOfTextAtSize(scanText, 8);
      page.drawText(scanText, {
        x: qrX + (qrSize - scanWidth) / 2,
        y: qrY - 12,
        size: 8,
        font: helvetica,
        color: grayColor,
      });
    } else {
      // Fallback to text URL if QR generation fails
      const verifyText = `Verify: raihanraaz.me`;
      const verifyWidth = helvetica.widthOfTextAtSize(verifyText, 9);
      page.drawText(verifyText, {
        x: qrSectionX + (100 - verifyWidth) / 2,
        y: signatureY + 20,
        size: 9,
        font: helvetica,
        color: primaryBlue,
      });
    }

    // Bottom decorative line
    page.drawLine({
      start: { x: margin + 60, y: margin + 28 },
      end: { x: width - margin - 60, y: margin + 28 },
      thickness: 1.5,
      color: lightGoldColor,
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
