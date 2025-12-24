import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const WHATSAPP_NUMBER = "8801970736970"; // Bangladesh WhatsApp Business number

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

    // Generate WhatsApp message with complete order details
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

    // Send email to customer
    const emailResult = await resend.emails.send({
      from: "Orders <administrator@raihanraaz.me>",
      to: [body.customerEmail],
      subject: `Order Received - ${body.orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0f172a; color: #e2e8f0;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #f59e0b; margin: 0;">Order Received!</h1>
          </div>
          
          <div style="background: #1e293b; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #f59e0b; margin-top: 0;">Order Details</h2>
            <p><strong>Order Number:</strong> ${body.orderNumber}</p>
            <p><strong>Product:</strong> ${body.productTitle}</p>
            <p><strong>Amount:</strong> ৳${body.amount}</p>
            <p><strong>Payment Method:</strong> ${body.paymentMethod.toUpperCase()}</p>
            <p><strong>Transaction ID:</strong> ${body.transactionId}</p>
          </div>

          <div style="background: #1e293b; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #10b981; margin-top: 0;">What's Next?</h3>
            <ol style="color: #94a3b8; padding-left: 20px;">
              <li>We will verify your payment within 24 hours</li>
              <li>Once verified, you'll receive access to your ${body.productType === 'course' ? 'course' : 'product'}</li>
              <li>Check your email for the confirmation and access details</li>
            </ol>
          </div>

          <p style="color: #64748b; text-align: center; font-size: 12px;">
            If you have any questions, please contact us via WhatsApp or email.
          </p>
        </div>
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