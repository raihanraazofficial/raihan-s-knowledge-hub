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
  invoiceHtml?: string;
  amount?: number;
  currency?: string;
  paymentMethod?: string;
  transactionId?: string;
  postTitle?: string;
  commentAuthor?: string;
  commentContent?: string;
  postUrl?: string;
  lessonTitle?: string;
  trackingNumber?: string;
  courierName?: string;
  shippingAddress?: string;
  downloadUrl?: string;
}

// Professional email wrapper template
const wrapEmail = (headerBg: string, headerIcon: string, headerTitle: string, headerSubtitle: string, content: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #0f172a;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
          
          <!-- Logo -->
          <tr>
            <td style="padding: 25px 40px 0; text-align: center;">
              <img src="https://fwtmnqbugpqgbpetmgyg.supabase.co/storage/v1/object/public/blog-images/rr-logo.png" alt="RR Academy" style="height: 50px; width: auto;" onerror="this.style.display='none'">
            </td>
          </tr>
          
          <!-- Header -->
          <tr>
            <td style="background: ${headerBg}; padding: 35px 40px 30px; text-align: center; margin-top: 15px;">
              <div style="font-size: 45px; margin-bottom: 12px;">${headerIcon}</div>
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">
                ${headerTitle}
              </h1>
              ${headerSubtitle ? `<p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">${headerSubtitle}</p>` : ''}
            </td>
          </tr>
          
          <!-- Body -->
          <tr>
            <td style="padding: 35px 40px;">
              ${content}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background: #0f172a; padding: 30px 40px; text-align: center; border-top: 1px solid #1e293b;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="text-align: center; padding-bottom: 15px;">
                    <a href="https://www.raihanraaz.me" style="color: #f59e0b; text-decoration: none; font-size: 14px; font-weight: 600;">🌐 Website</a>
                    <span style="color: #334155; margin: 0 10px;">|</span>
                    <a href="https://wa.me/8801970736970" style="color: #25D366; text-decoration: none; font-size: 14px; font-weight: 600;">💬 WhatsApp</a>
                    <span style="color: #334155; margin: 0 10px;">|</span>
                    <a href="mailto:administrator@raihanraaz.me" style="color: #60a5fa; text-decoration: none; font-size: 14px; font-weight: 600;">📧 Email</a>
                  </td>
                </tr>
              </table>
              <p style="margin: 0 0 10px; color: #64748b; font-size: 13px;">
                © 2025 RR Academy by Raihan Raaz
              </p>
              <p style="margin: 0; color: #475569; font-size: 12px;">
                <a href="https://www.raihanraaz.me" style="color: #f59e0b; text-decoration: none;">www.raihanraaz.me</a>
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      type, to, customerName, productName, orderNumber, courseName,
      paymentStatus, amountPaid, totalAmount, expiresAt, daysRemaining,
      invoiceHtml, amount, currency, paymentMethod, transactionId,
      postTitle, commentAuthor, commentContent, postUrl, lessonTitle,
      trackingNumber, courierName, shippingAddress, downloadUrl
    }: NotificationRequest = await req.json();

    console.log(`Sending ${type} notification to ${to}`);

    let subject = "";
    let html = "";

    switch (type) {
      case "payment_verified":
        subject = "✅ Payment Verified - Your Order is Confirmed!";
        html = wrapEmail(
          "linear-gradient(135deg, #10b981 0%, #059669 100%)",
          "✅",
          "Payment Verified!",
          "Your order has been confirmed",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>! 👋</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Great news! Your payment has been verified successfully. You now have full access to your purchase.
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px; border-left: 4px solid #10b981;">
                <h3 style="margin: 0 0 15px; color: #10b981; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">📦 Order Details</h3>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 8px 0; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 8px 0; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 8px 0; text-align: right;"><span style="background: #10b981; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">✓ Verified</span></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="https://www.raihanraaz.me/student" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #0f172a; text-decoration: none; padding: 14px 35px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                  🚀 Access Your Purchase
                </a>
              </td>
            </tr>
          </table>
          
          <p style="margin: 25px 0 0; color: #64748b; font-size: 13px; text-align: center;">
            Thank you for choosing RR Academy! 🎉
          </p>
          `
        );
        break;

      case "payment_rejected":
        subject = "❌ Payment Verification Issue - Action Required";
        html = wrapEmail(
          "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
          "❌",
          "Payment Not Verified",
          "We need your help to resolve this",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Unfortunately, we could not verify your payment for <strong style="color: #e2e8f0;">${productName}</strong>. Please check the details below.
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: rgba(239, 68, 68, 0.1); border-radius: 12px; padding: 25px; border-left: 4px solid #ef4444;">
                <h3 style="margin: 0 0 15px; color: #f87171; font-size: 14px;">⚠️ Common Issues</h3>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr><td style="padding: 6px 0; color: #94a3b8; font-size: 14px;">• Incorrect transaction ID entered</td></tr>
                  <tr><td style="padding: 6px 0; color: #94a3b8; font-size: 14px;">• Amount sent doesn't match</td></tr>
                  <tr><td style="padding: 6px 0; color: #94a3b8; font-size: 14px;">• Wrong payment number used</td></tr>
                  <tr><td style="padding: 6px 0; color: #94a3b8; font-size: 14px;">• Transaction still processing</td></tr>
                </table>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 20px; text-align: center;">
                <p style="margin: 0 0 15px; color: #e2e8f0; font-size: 14px;">Need help? Contact our support team</p>
                <a href="https://wa.me/8801970736970" style="display: inline-block; background: #25D366; color: white; text-decoration: none; padding: 12px 25px; border-radius: 8px; font-weight: 600; font-size: 14px;">
                  💬 WhatsApp Support
                </a>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "course_access":
        subject = "🎓 Welcome! Your Course Access is Ready";
        html = wrapEmail(
          "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
          "🎓",
          "Course Access Granted!",
          "Start your learning journey today",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>! 🎉</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Congratulations! You now have access to <strong style="color: #60a5fa;">${courseName || productName}</strong>. Let's begin your learning journey!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: linear-gradient(135deg, #1e3a5f 0%, #1e293b 100%); border-radius: 12px; padding: 25px; text-align: center;">
                <div style="font-size: 40px; margin-bottom: 15px;">📚</div>
                <h3 style="margin: 0 0 10px; color: #e2e8f0; font-size: 18px;">${courseName || productName}</h3>
                <span style="background: #10b981; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">✓ Active</span>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 20px;">
                <h4 style="margin: 0 0 15px; color: #f59e0b; font-size: 14px;">🚀 What You Can Do Now</h4>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr><td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">📺 Watch video lessons</td></tr>
                  <tr><td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">📝 Take quizzes and assessments</td></tr>
                  <tr><td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">📊 Track your progress</td></tr>
                  <tr><td style="padding: 8px 0; color: #94a3b8; font-size: 14px;">🏆 Earn your certificate</td></tr>
                </table>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="https://www.raihanraaz.me/student" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; text-decoration: none; padding: 14px 35px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                  📚 Start Learning Now
                </a>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "payment_updated":
        const statusColor = paymentStatus === 'full' ? '#10b981' : paymentStatus === 'partial' ? '#f59e0b' : '#64748b';
        const statusLabel = paymentStatus === 'full' ? 'Full Payment' : paymentStatus === 'partial' ? 'Partial Payment' : 'Pending';
        const statusEmoji = paymentStatus === 'full' ? '✅' : paymentStatus === 'partial' ? '⏳' : '⏸️';
        subject = `💳 Payment Update - ${statusLabel}`;
        html = wrapEmail(
          paymentStatus === 'full' ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
          statusEmoji,
          statusLabel,
          `Payment status for ${courseName || productName}`,
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your payment status for <strong style="color: #e2e8f0;">${courseName || productName}</strong> has been updated.
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;"><span style="background: ${statusColor}; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">${statusLabel}</span></td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Amount Paid</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #10b981; font-size: 16px; font-weight: 700;">৳${amountPaid?.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Total Amount</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 16px;">৳${totalAmount?.toLocaleString()}</td>
                  </tr>
                  ${paymentStatus === 'partial' ? `
                  <tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Remaining</td>
                    <td style="padding: 10px 0; text-align: right; color: #f59e0b; font-size: 16px; font-weight: 700;">৳${((totalAmount || 0) - (amountPaid || 0)).toLocaleString()}</td>
                  </tr>
                  ` : ''}
                </table>
              </td>
            </tr>
          </table>
          
          ${paymentStatus === 'full' ? `
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 20px;">
            <tr>
              <td style="background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
                <p style="margin: 0; color: #10b981; font-size: 14px;">🎉 You now have full access to all course materials!</p>
              </td>
            </tr>
          </table>
          ` : `
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 20px;">
            <tr>
              <td style="background: rgba(245, 158, 11, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
                <p style="margin: 0; color: #f59e0b; font-size: 14px;">⏳ Please complete the remaining payment to maintain full access.</p>
              </td>
            </tr>
          </table>
          `}
          `
        );
        break;

      case "access_expiring":
        subject = `⚠️ Course Access Expiring - ${daysRemaining} Days Left`;
        html = wrapEmail(
          "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
          "⏰",
          "Access Expiring Soon!",
          `Only ${daysRemaining} days remaining`,
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your access to <strong style="color: #e2e8f0;">${courseName || productName}</strong> is expiring soon. Don't miss out on completing your course!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: rgba(245, 158, 11, 0.1); border-radius: 12px; padding: 30px; text-align: center; border: 2px dashed #f59e0b;">
                <div style="font-size: 50px; margin-bottom: 10px;">⏳</div>
                <p style="margin: 0 0 5px; color: #f59e0b; font-size: 36px; font-weight: 700;">${daysRemaining}</p>
                <p style="margin: 0; color: #94a3b8; font-size: 14px;">days remaining</p>
                <p style="margin: 15px 0 0; color: #e2e8f0; font-size: 14px;">
                  Expires: ${expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Soon'}
                </p>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="https://www.raihanraaz.me/student" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #0f172a; text-decoration: none; padding: 14px 35px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                  📚 Continue Learning
                </a>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "access_expired":
        subject = "❌ Course Access Has Expired";
        html = wrapEmail(
          "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
          "⌛",
          "Access Expired",
          "Your course access has ended",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your access to <strong style="color: #e2e8f0;">${courseName || productName}</strong> has expired. But don't worry - you can renew anytime!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px; text-align: center;">
                <p style="margin: 0 0 10px; color: #64748b; font-size: 14px;">Expired on</p>
                <p style="margin: 0; color: #e2e8f0; font-size: 16px;">${expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Recently'}</p>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 20px;">
            <tr>
              <td style="background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 20px;">
                <h4 style="margin: 0 0 10px; color: #10b981; font-size: 14px;">💡 Good News!</h4>
                <p style="margin: 0; color: #94a3b8; font-size: 14px;">Contact us to renew your access and continue where you left off.</p>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="https://wa.me/8801970736970" style="display: inline-block; background: #25D366; color: white; text-decoration: none; padding: 14px 35px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                  💬 Contact to Renew
                </a>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "invoice":
        subject = `🧾 Invoice - Order ${orderNumber}`;
        html = invoiceHtml || wrapEmail(
          "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
          "🧾",
          "Invoice",
          `Order #${orderNumber}`,
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Thank you for your purchase! Here's your invoice details:
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Payment Method</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${paymentMethod}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Transaction ID</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #a78bfa; font-size: 14px; font-family: monospace;">${transactionId}</td>
                  </tr>
                  <tr>
                    <td style="padding: 15px 0 0; color: #e2e8f0; font-size: 16px; font-weight: 600;">Total Amount</td>
                    <td style="padding: 15px 0 0; text-align: right; color: #10b981; font-size: 24px; font-weight: 700;">${currency || 'BDT'} ${amount?.toLocaleString()}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "blog_comment":
        subject = `💬 New Comment on "${postTitle}"`;
        html = wrapEmail(
          "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
          "💬",
          "New Comment!",
          `Someone commented on your post`,
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Someone has commented on your blog post <strong style="color: #22d3ee;">"${postTitle}"</strong>
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <p style="margin: 0 0 10px; color: #22d3ee; font-size: 14px; font-weight: 600;">${commentAuthor} says:</p>
                <p style="margin: 0; color: #e2e8f0; font-size: 15px; line-height: 1.7; font-style: italic; border-left: 3px solid #06b6d4; padding-left: 15px;">"${commentContent}"</p>
              </td>
            </tr>
          </table>
          
          ${postUrl ? `
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="${postUrl}" style="display: inline-block; background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%); color: white; text-decoration: none; padding: 14px 35px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                  👀 View Comment
                </a>
              </td>
            </tr>
          </table>
          ` : ''}
          `
        );
        break;

      case "discussion_reply":
        subject = `💬 New Reply to Your Discussion`;
        html = wrapEmail(
          "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
          "💬",
          "New Reply!",
          `Someone replied to your discussion`,
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Someone replied to your discussion in <strong style="color: #22d3ee;">${lessonTitle || courseName}</strong>
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <p style="margin: 0 0 10px; color: #22d3ee; font-size: 14px; font-weight: 600;">${commentAuthor} replied:</p>
                <p style="margin: 0; color: #e2e8f0; font-size: 15px; line-height: 1.7; font-style: italic; border-left: 3px solid #06b6d4; padding-left: 15px;">"${commentContent}"</p>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "shipment_processing":
        subject = "📦 Your Order is Being Prepared!";
        html = wrapEmail(
          "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
          "📦",
          "Order Processing",
          "We're preparing your order",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>! 👋</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Great news! Your order is now being prepared for shipment.
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 10px 0; text-align: right;"><span style="background: #f59e0b; color: #0f172a; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">📦 Processing</span></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <!-- Progress Bar -->
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Ordered</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #f59e0b; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">📦</div><p style="color: #f59e0b; font-size: 11px; margin: 5px 0 0;">Processing</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #334155; border-radius: 50%; margin: 0 auto; line-height: 30px; color: #64748b; font-size: 14px;">3</div><p style="color: #64748b; font-size: 11px; margin: 5px 0 0;">Shipped</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #334155; border-radius: 50%; margin: 0 auto; line-height: 30px; color: #64748b; font-size: 14px;">4</div><p style="color: #64748b; font-size: 11px; margin: 5px 0 0;">Delivered</p></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <p style="margin: 25px 0 0; color: #94a3b8; font-size: 14px; text-align: center;">
            We'll notify you once your order has been shipped! 🚚
          </p>
          `
        );
        break;

      case "shipment_shipped":
        subject = "🚚 Your Order is On Its Way!";
        html = wrapEmail(
          "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
          "🚚",
          "Order Shipped!",
          "Your package is on its way",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>! 🎉</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your order has been shipped and is on its way to you!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  ${courierName ? `<tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Courier</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${courierName}</td>
                  </tr>` : ''}
                  ${trackingNumber ? `<tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Tracking Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #60a5fa; font-size: 14px; font-family: monospace;">${trackingNumber}</td>
                  </tr>` : ''}
                  ${shippingAddress ? `<tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Shipping To</td>
                    <td style="padding: 10px 0; text-align: right; color: #e2e8f0; font-size: 14px;">${shippingAddress}</td>
                  </tr>` : ''}
                </table>
              </td>
            </tr>
          </table>
          
          <!-- Progress Bar -->
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Ordered</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Processing</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #3b82f6; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">🚚</div><p style="color: #3b82f6; font-size: 11px; margin: 5px 0 0;">Shipped</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #334155; border-radius: 50%; margin: 0 auto; line-height: 30px; color: #64748b; font-size: 14px;">4</div><p style="color: #64748b; font-size: 11px; margin: 5px 0 0;">Delivered</p></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "shipment_in_transit":
        subject = "🚛 Your Order is In Transit!";
        html = wrapEmail(
          "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
          "🚛",
          "In Transit!",
          "Your package is almost there",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>!</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your order is currently in transit and will arrive soon!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  ${courierName ? `<tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Courier</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${courierName}</td>
                  </tr>` : ''}
                  ${trackingNumber ? `<tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Tracking Number</td>
                    <td style="padding: 10px 0; text-align: right; color: #a78bfa; font-size: 14px; font-family: monospace;">${trackingNumber}</td>
                  </tr>` : ''}
                </table>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 20px;">
            <tr>
              <td style="background: rgba(139, 92, 246, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
                <p style="margin: 0; color: #a78bfa; font-size: 14px;">📍 Please ensure someone is available to receive the package</p>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "shipment_delivered":
        subject = "✅ Your Order Has Been Delivered!";
        html = wrapEmail(
          "linear-gradient(135deg, #10b981 0%, #059669 100%)",
          "🎁",
          "Delivered!",
          "Your order has arrived",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>! 🎉</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your order has been successfully delivered! We hope you love your purchase.
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 10px 0; text-align: right;"><span style="background: #10b981; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">✓ Delivered</span></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <!-- Progress Bar Complete -->
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Ordered</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Processing</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Shipped</p></td>
                    <td style="text-align: center; width: 25%;"><div style="width: 30px; height: 30px; background: #10b981; border-radius: 50%; margin: 0 auto; line-height: 30px; font-size: 14px;">✓</div><p style="color: #10b981; font-size: 11px; margin: 5px 0 0;">Delivered</p></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="background: rgba(245, 158, 11, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
                <p style="margin: 0 0 10px; color: #f59e0b; font-size: 14px; font-weight: 600;">⭐ Enjoying your purchase?</p>
                <p style="margin: 0; color: #94a3b8; font-size: 13px;">Share your experience with us!</p>
              </td>
            </tr>
          </table>
          `
        );
        break;

      case "order_returned":
        subject = "🔄 Order Return Processed";
        html = wrapEmail(
          "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
          "🔄",
          "Return Processed",
          "Your return has been completed",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your return request for order <strong style="color: #e2e8f0;">${orderNumber}</strong> has been processed.
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 10px 0; text-align: right;"><span style="background: #f59e0b; color: #0f172a; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">🔄 Returned</span></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <p style="margin: 25px 0 0; color: #94a3b8; font-size: 14px; text-align: center;">
            If you have questions about your refund, please contact our support team.
          </p>
          `
        );
        break;

      case "order_replacement":
        subject = "🔄 Replacement Product Being Shipped!";
        html = wrapEmail(
          "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
          "📦",
          "Replacement on the Way!",
          "We're sending a replacement",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>,</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            We're sending a replacement product for your order. We apologize for any inconvenience!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Order Number</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #f59e0b; font-size: 14px; font-weight: 600;">${orderNumber}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #64748b; font-size: 14px;">Product</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right; color: #e2e8f0; font-size: 14px;">${productName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 10px 0; text-align: right;"><span style="background: #3b82f6; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">🔄 Replacement</span></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          
          <p style="margin: 25px 0 0; color: #94a3b8; font-size: 14px; text-align: center;">
            You'll receive tracking information once it's dispatched. Thank you for your patience! 🙏
          </p>
          `
        );
        break;

      case "digital_product_access":
        subject = "📥 Your Digital Product is Ready!";
        html = wrapEmail(
          "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
          "📥",
          "Download Ready!",
          "Your digital product is available",
          `
          <p style="margin: 0 0 20px; color: #e2e8f0; font-size: 16px;">Hello <strong style="color: #f59e0b;">${customerName}</strong>! 🎉</p>
          <p style="margin: 0 0 25px; color: #94a3b8; font-size: 15px; line-height: 1.7;">
            Your payment has been verified and your download is now available!
          </p>
          
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr>
              <td style="background: linear-gradient(135deg, #1e1e3f 0%, #1e293b 100%); border-radius: 12px; padding: 30px; text-align: center;">
                <div style="font-size: 50px; margin-bottom: 15px;">📦</div>
                <h3 style="margin: 0 0 10px; color: #e2e8f0; font-size: 18px;">${productName}</h3>
                <span style="background: #10b981; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;">✓ Ready for Download</span>
              </td>
            </tr>
          </table>
          
          ${downloadUrl ? `
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="${downloadUrl}" style="display: inline-block; background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                  📥 Download Now
                </a>
              </td>
            </tr>
          </table>
          <p style="margin: 20px 0 0; color: #64748b; font-size: 13px; text-align: center;">
            You can also download from your <a href="https://www.raihanraaz.me/customer" style="color: #a78bfa;">Customer Dashboard</a>
          </p>
          ` : `
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
            <tr>
              <td style="text-align: center;">
                <a href="https://www.raihanraaz.me/customer" style="display: inline-block; background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                  📥 Go to Dashboard
                </a>
              </td>
            </tr>
          </table>
          `}
          `
        );
        break;

      default:
        console.error("Unknown notification type:", type);
        throw new Error(`Unknown notification type: ${type}`);
    }

    if (!html || !subject) {
      throw new Error(`Missing html or subject for notification type: ${type}`);
    }

    const emailResponse = await resend.emails.send({
      from: "RR Academy <administrator@raihanraaz.me>",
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
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
