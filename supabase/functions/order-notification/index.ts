import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const WHATSAPP_NUMBER = "8801970736970";

interface OrderNotificationRequest {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productTitle: string;
  productType: string;
  amount: number;
  paymentMethod: string;
  transactionId: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body: OrderNotificationRequest = await req.json();
    console.log("Processing order notification:", body.orderNumber);

    const whatsappMessage = encodeURIComponent(
      `🛒 *New Order - Payment Verification Request*\n\n` +
      `📋 *Order Number:* ${body.orderNumber}\n` +
      `👤 *Customer Name:* ${body.customerName}\n` +
      `📧 *Email:* ${body.customerEmail}\n` +
      `📱 *Phone:* ${body.customerPhone}\n\n` +
      `📦 *Product:* ${body.productTitle}\n` +
      `📂 *Type:* ${body.productType}\n` +
      `💰 *Amount:* ৳${body.amount}\n` +
      `💳 *Payment Method:* ${body.paymentMethod.toUpperCase()}\n` +
      `🆔 *Transaction ID:* ${body.transactionId}\n\n` +
      `*Payment Numbers:*\n` +
      `bKash/Nagad: 01970736970 (Personal)\n` +
      `Rocket: 019707369709 (Personal)\n\n` +
      `Please verify this payment and confirm the order.`
    );

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`;

    // Send professional email to customer
    const emailResult = await resend.emails.send({
      from: "RR Academy <administrator@raihanraaz.me>",
      to: [body.customerEmail],
      subject: `🎉 Order Confirmed - ${body.orderNumber}`,
      html: `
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
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 40px 30px; text-align: center;">
              <div style="font-size: 50px; margin-bottom: 10px;">🎉</div>
              <h1 style="margin: 0; color: #ffffff; font-size: 26px; font-weight: 700;">
                Order Received!
              </h1>
              <p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 15px;">
                Thank you for your purchase, ${body.customerName}!
              </p>
            </td>
          </tr>
          
          <!-- Order Summary -->
          <tr>
            <td style="padding: 40px;">
              <!-- Order Number Badge -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="background: rgba(245, 158, 11, 0.1); border-radius: 8px; padding: 15px; text-align: center; margin-bottom: 25px;">
                    <p style="margin: 0; color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Order Number</p>
                    <p style="margin: 5px 0 0; color: #f59e0b; font-size: 20px; font-weight: 700;">${body.orderNumber}</p>
                  </td>
                </tr>
              </table>
              
              <!-- Product Details -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
                <tr>
                  <td style="background: #1e293b; border-radius: 12px; padding: 25px;">
                    <h3 style="margin: 0 0 20px; color: #f59e0b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
                      📦 Order Details
                    </h3>
                    
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 14px;">Product</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #e2e8f0; font-size: 14px; font-weight: 600;">${body.productTitle}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 14px;">Type</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #e2e8f0; font-size: 14px;">${body.productType === 'course' ? '📚 Course' : '📦 Product'}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 14px;">Payment Method</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #e2e8f0; font-size: 14px;">${body.paymentMethod.toUpperCase()}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
                          <span style="color: #64748b; font-size: 14px;">Transaction ID</span>
                        </td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
                          <span style="color: #f59e0b; font-size: 14px; font-family: monospace;">${body.transactionId}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 15px 0 0;">
                          <span style="color: #e2e8f0; font-size: 16px; font-weight: 600;">Total Amount</span>
                        </td>
                        <td style="padding: 15px 0 0; text-align: right;">
                          <span style="color: #10b981; font-size: 24px; font-weight: 700;">৳${body.amount}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <!-- What's Next -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
                <tr>
                  <td style="background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 25px;">
                    <h3 style="margin: 0 0 15px; color: #10b981; font-size: 16px; font-weight: 600;">
                      🚀 What Happens Next?
                    </h3>
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                      <tr>
                        <td style="padding: 8px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 30px; vertical-align: top;">
                                <div style="width: 24px; height: 24px; background: #10b981; border-radius: 50%; text-align: center; line-height: 24px; color: white; font-size: 12px; font-weight: bold;">1</div>
                              </td>
                              <td style="color: #94a3b8; font-size: 14px; padding-left: 10px;">We'll verify your payment within 24 hours</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 30px; vertical-align: top;">
                                <div style="width: 24px; height: 24px; background: #10b981; border-radius: 50%; text-align: center; line-height: 24px; color: white; font-size: 12px; font-weight: bold;">2</div>
                              </td>
                              <td style="color: #94a3b8; font-size: 14px; padding-left: 10px;">You'll receive a confirmation email once verified</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0;">
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                            <tr>
                              <td style="width: 30px; vertical-align: top;">
                                <div style="width: 24px; height: 24px; background: #10b981; border-radius: 50%; text-align: center; line-height: 24px; color: white; font-size: 12px; font-weight: bold;">3</div>
                              </td>
                              <td style="color: #94a3b8; font-size: 14px; padding-left: 10px;">${body.productType === 'course' ? 'Access your course from your dashboard' : 'Your product will be delivered soon'}</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              
              <!-- Support -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top: 25px;">
                <tr>
                  <td style="text-align: center; padding: 20px 0;">
                    <p style="margin: 0 0 15px; color: #94a3b8; font-size: 14px;">
                      Need help? Contact us anytime
                    </p>
                    <a href="https://wa.me/8801970736970" style="display: inline-block; background: #25D366; color: white; text-decoration: none; padding: 12px 25px; border-radius: 8px; font-weight: 600; font-size: 14px;">
                      💬 WhatsApp Support
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background: #0f172a; padding: 30px 40px; text-align: center; border-top: 1px solid #1e293b;">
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
      `,
    });

    console.log("Email sent:", emailResult);

    return new Response(
      JSON.stringify({ 
        success: true, 
        whatsappUrl,
        message: "Order notification sent" 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Order notification error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
