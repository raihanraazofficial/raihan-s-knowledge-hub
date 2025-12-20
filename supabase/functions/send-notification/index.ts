import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: "payment_verified" | "payment_rejected" | "course_access" | "payment_updated" | "access_expiring" | "access_expired" | "invoice" | "blog_comment" | "discussion_reply" | "shipment_processing" | "shipment_shipped" | "shipment_in_transit" | "shipment_delivered" | "order_returned" | "order_replacement" | "digital_product_access";
  to: string;
  customerName: string;
  productName: string;
  orderNumber?: string;
  courseName?: string;
  paymentStatus?: string;
  amountPaid?: number;
  totalAmount?: number;
  expiresAt?: string;
  daysRemaining?: number;
  // Invoice specific
  invoiceHtml?: string;
  amount?: number;
  currency?: string;
  paymentMethod?: string;
  transactionId?: string;
  // Blog/Discussion specific
  postTitle?: string;
  commentAuthor?: string;
  commentContent?: string;
  postUrl?: string;
  lessonTitle?: string;
  // Shipment specific
  trackingNumber?: string;
  courierName?: string;
  shippingAddress?: string;
  // Digital product specific
  downloadUrl?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      type, 
      to, 
      customerName, 
      productName, 
      orderNumber, 
      courseName,
      paymentStatus,
      amountPaid,
      totalAmount,
      expiresAt,
      daysRemaining,
      invoiceHtml,
      amount,
      currency,
      paymentMethod,
      transactionId,
      postTitle,
      commentAuthor,
      commentContent,
      postUrl,
      lessonTitle,
      trackingNumber,
      courierName,
      shippingAddress,
      downloadUrl
    }: NotificationRequest = await req.json();

    console.log(`Sending ${type} notification to ${to}`);

    let subject = "";
    let html = "";

    switch (type) {
      case "payment_verified":
        subject = "✅ Payment Verified - Order Confirmed";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #16a34a;">Payment Verified!</h1>
            <p>Dear ${customerName},</p>
            <p>Great news! Your payment for <strong>${productName}</strong> has been verified successfully.</p>
            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
            </div>
            <p>You now have full access to your purchase. Log in to your account to get started!</p>
            <p>Thank you for your purchase.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "payment_rejected":
        subject = "❌ Payment Could Not Be Verified";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #dc2626;">Payment Verification Issue</h1>
            <p>Dear ${customerName},</p>
            <p>Unfortunately, we could not verify your payment for <strong>${productName}</strong>.</p>
            <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
            </div>
            <p>Please ensure you have:</p>
            <ul>
              <li>Entered the correct transaction ID</li>
              <li>Sent the exact amount</li>
              <li>Used the correct payment number</li>
            </ul>
            <p>If you believe this is an error, please contact our support team with your transaction details.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "course_access":
        subject = "🎓 Course Access Granted - Start Learning!";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #2563eb;">Welcome to Your Course!</h1>
            <p>Dear ${customerName},</p>
            <p>You now have access to <strong>${courseName || productName}</strong>!</p>
            <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Course:</strong> ${courseName || productName}</p>
            </div>
            <p>Here's what you can do next:</p>
            <ul>
              <li>Log in to your student dashboard</li>
              <li>Start watching the course lessons</li>
              <li>Track your progress as you learn</li>
              <li>Get your certificate upon completion</li>
            </ul>
            <p>Happy learning!</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "payment_updated":
        const statusColor = paymentStatus === 'full' ? '#16a34a' : paymentStatus === 'partial' ? '#f59e0b' : '#6b7280';
        const statusLabel = paymentStatus === 'full' ? 'Full Payment Received' : paymentStatus === 'partial' ? 'Partial Payment Received' : 'Payment Pending';
        subject = `💳 Payment Status Updated - ${statusLabel}`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: ${statusColor};">${statusLabel}</h1>
            <p>Dear ${customerName},</p>
            <p>Your payment status for <strong>${courseName || productName}</strong> has been updated.</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Course:</strong> ${courseName || productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${paymentStatus?.toUpperCase()}</span></p>
              <p style="margin: 10px 0 0 0;"><strong>Amount Paid:</strong> ৳${amountPaid?.toLocaleString()}</p>
              <p style="margin: 10px 0 0 0;"><strong>Total Amount:</strong> ৳${totalAmount?.toLocaleString()}</p>
              ${paymentStatus === 'partial' ? `<p style="margin: 10px 0 0 0;"><strong>Remaining:</strong> ৳${((totalAmount || 0) - (amountPaid || 0)).toLocaleString()}</p>` : ''}
            </div>
            ${paymentStatus === 'full' ? '<p>You now have full access to all course materials!</p>' : '<p>Please complete the remaining payment to maintain full access.</p>'}
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "access_expiring":
        subject = `⚠️ Course Access Expiring Soon - ${daysRemaining} Days Left`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #f59e0b;">Your Course Access is Expiring Soon!</h1>
            <p>Dear ${customerName},</p>
            <p>Your access to <strong>${courseName || productName}</strong> will expire in <strong>${daysRemaining} days</strong>.</p>
            <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Course:</strong> ${courseName || productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Expires On:</strong> ${expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Soon'}</p>
            </div>
            <p>To continue learning after this date, please renew your access.</p>
            <p>If you haven't completed the course yet, we recommend finishing the remaining lessons before your access expires.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "access_expired":
        subject = "❌ Course Access Has Expired";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #dc2626;">Your Course Access Has Expired</h1>
            <p>Dear ${customerName},</p>
            <p>Your access to <strong>${courseName || productName}</strong> has expired.</p>
            <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Course:</strong> ${courseName || productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Expired On:</strong> ${expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Recently'}</p>
            </div>
            <p>Don't worry! You can renew your access to continue where you left off.</p>
            <p>Contact our support team to extend your course access.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "invoice":
        subject = `🧾 Invoice - Order ${orderNumber}`;
        html = invoiceHtml || `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #2563eb;">Invoice</h1>
            <p>Dear ${customerName},</p>
            <p>Thank you for your purchase!</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount:</strong> ${currency || 'BDT'} ${amount?.toLocaleString()}</p>
              <p style="margin: 10px 0 0 0;"><strong>Payment Method:</strong> ${paymentMethod}</p>
              <p style="margin: 10px 0 0 0;"><strong>Transaction ID:</strong> ${transactionId}</p>
            </div>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "blog_comment":
        subject = `💬 New Comment on "${postTitle}"`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #2563eb;">New Comment on Your Blog Post</h1>
            <p>Dear ${customerName},</p>
            <p>Someone has commented on your blog post <strong>"${postTitle}"</strong>.</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Commented by:</strong> ${commentAuthor}</p>
              <p style="margin: 10px 0 0 0;"><strong>Comment:</strong></p>
              <p style="margin: 10px 0 0 0; padding: 10px; background: white; border-radius: 4px; font-style: italic;">${commentContent}</p>
            </div>
            ${postUrl ? `<p><a href="${postUrl}" style="color: #2563eb;">View Comment →</a></p>` : ''}
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "shipment_processing":
        subject = "📦 Your Order is Being Prepared";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #f59e0b;">Order Being Prepared!</h1>
            <p>Dear ${customerName},</p>
            <p>Great news! Your order <strong>${orderNumber}</strong> is now being prepared for shipment.</p>
            <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> Processing</p>
            </div>
            <p>We'll notify you once your order has been shipped.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "shipment_shipped":
        subject = "🚚 Your Order Has Been Shipped!";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #2563eb;">Your Order is On Its Way!</h1>
            <p>Dear ${customerName},</p>
            <p>Your order <strong>${orderNumber}</strong> has been shipped!</p>
            <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              ${courierName ? `<p style="margin: 10px 0 0 0;"><strong>Courier:</strong> ${courierName}</p>` : ''}
              ${trackingNumber ? `<p style="margin: 10px 0 0 0;"><strong>Tracking Number:</strong> ${trackingNumber}</p>` : ''}
              ${shippingAddress ? `<p style="margin: 10px 0 0 0;"><strong>Shipping To:</strong> ${shippingAddress}</p>` : ''}
            </div>
            <p>You can track your order status in your customer dashboard.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "shipment_in_transit":
        subject = "🚛 Your Order is In Transit";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #8b5cf6;">Your Order is In Transit!</h1>
            <p>Dear ${customerName},</p>
            <p>Your order <strong>${orderNumber}</strong> is currently in transit and will arrive soon!</p>
            <div style="background: #f5f3ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              ${courierName ? `<p style="margin: 10px 0 0 0;"><strong>Courier:</strong> ${courierName}</p>` : ''}
              ${trackingNumber ? `<p style="margin: 10px 0 0 0;"><strong>Tracking Number:</strong> ${trackingNumber}</p>` : ''}
            </div>
            <p>Please ensure someone is available to receive the package.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "shipment_delivered":
        subject = "✅ Your Order Has Been Delivered!";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #16a34a;">Order Delivered Successfully!</h1>
            <p>Dear ${customerName},</p>
            <p>Your order <strong>${orderNumber}</strong> has been delivered!</p>
            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> <span style="color: #16a34a; font-weight: bold;">Delivered ✓</span></p>
            </div>
            <p>Thank you for shopping with us! We hope you enjoy your purchase.</p>
            <p>If you have any questions or concerns about your order, please don't hesitate to contact us.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "order_returned":
        subject = "🔄 Order Return Processed";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #f59e0b;">Order Return Processed</h1>
            <p>Dear ${customerName},</p>
            <p>Your return request for order <strong>${orderNumber}</strong> has been processed.</p>
            <div style="background: #fffbeb; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> <span style="color: #f59e0b; font-weight: bold;">Returned</span></p>
            </div>
            <p>If you have any questions about your refund or the return process, please contact our support team.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "order_replacement":
        subject = "🔄 Replacement Product Being Shipped";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #3b82f6;">Replacement Product On The Way!</h1>
            <p>Dear ${customerName},</p>
            <p>Great news! We are sending a replacement product for your order <strong>${orderNumber}</strong>.</p>
            <div style="background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> <span style="color: #3b82f6; font-weight: bold;">Replacement Processing</span></p>
            </div>
            <p>Your replacement is being prepared and will be shipped soon. You will receive tracking information once it's dispatched.</p>
            <p>We apologize for any inconvenience and appreciate your patience.</p>
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      case "digital_product_access":
        subject = "📥 Your Digital Product is Ready for Download!";
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #8b5cf6;">Your Download is Ready!</h1>
            <p>Dear ${customerName},</p>
            <p>Great news! Your payment for <strong>${productName}</strong> has been verified and your download is now available.</p>
            <div style="background: #f5f3ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="margin: 10px 0 0 0;"><strong>Product:</strong> ${productName}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> <span style="color: #16a34a; font-weight: bold;">Ready for Download ✓</span></p>
            </div>
            ${downloadUrl ? `
              <div style="text-align: center; margin: 30px 0;">
                <a href="${downloadUrl}" style="display: inline-block; background: linear-gradient(135deg, #8b5cf6, #6366f1); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                  📥 Download Now
                </a>
              </div>
              <p style="color: #6b7280; font-size: 14px; text-align: center;">
                You can also download from your <a href="https://your-domain.com/customer-dashboard" style="color: #8b5cf6;">Customer Dashboard</a>
              </p>
            ` : `
              <p>Please log in to your <strong>Customer Dashboard</strong> to access your download.</p>
            `}
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Best regards,<br>
              The Team
            </p>
          </div>
        `;
        break;

      default:
        console.error("Unknown notification type:", type);
        throw new Error(`Unknown notification type: ${type}`);
    }

    if (!html || !subject) {
      console.error("Missing html or subject for notification type:", type);
      throw new Error(`Missing html or subject for notification type: ${type}`);
    }

    const emailResponse = await resend.emails.send({
      from: "Course Platform <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
