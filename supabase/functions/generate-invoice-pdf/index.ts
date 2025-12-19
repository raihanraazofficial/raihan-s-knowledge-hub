import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InvoiceData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productName: string;
  productType: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  transactionId: string;
  verifiedAt: string;
  discountAmount?: number;
  couponCode?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const invoiceData: InvoiceData = await req.json();
    console.log("Generating invoice for order:", invoiceData.orderNumber);

    const invoiceDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const subtotal = invoiceData.amount + (invoiceData.discountAmount || 0);
    const discount = invoiceData.discountAmount || 0;
    const total = invoiceData.amount;

    // Generate HTML invoice (can be converted to PDF by email client or frontend)
    const invoiceHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #333; }
    .header { text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #f59e0b; margin: 0; }
    .header p { color: #666; margin: 10px 0 0; }
    .invoice-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
    .invoice-info-block { flex: 1; }
    .invoice-info-block h3 { color: #f59e0b; margin-bottom: 10px; font-size: 14px; text-transform: uppercase; }
    .invoice-info-block p { margin: 5px 0; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin: 30px 0; }
    th { background: #1e293b; color: white; padding: 12px; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
    .totals { text-align: right; margin-top: 20px; }
    .totals p { margin: 8px 0; }
    .totals .total { font-size: 20px; font-weight: bold; color: #f59e0b; }
    .footer { text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #666; font-size: 12px; }
    .badge { display: inline-block; padding: 4px 12px; background: #22c55e; color: white; border-radius: 20px; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>INVOICE</h1>
    <p>Course Platform</p>
  </div>

  <div class="invoice-info">
    <div class="invoice-info-block">
      <h3>Bill To</h3>
      <p><strong>${invoiceData.customerName}</strong></p>
      <p>${invoiceData.customerEmail}</p>
      <p>${invoiceData.customerPhone}</p>
    </div>
    <div class="invoice-info-block" style="text-align: right;">
      <h3>Invoice Details</h3>
      <p><strong>Invoice #:</strong> ${invoiceData.orderNumber}</p>
      <p><strong>Date:</strong> ${invoiceDate}</p>
      <p><strong>Status:</strong> <span class="badge">PAID</span></p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th>Type</th>
        <th style="text-align: right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>${invoiceData.productName}</strong></td>
        <td style="text-transform: capitalize;">${invoiceData.productType}</td>
        <td style="text-align: right;">${invoiceData.currency} ${subtotal.toLocaleString()}</td>
      </tr>
      ${invoiceData.couponCode ? `
      <tr>
        <td colspan="2">Discount (${invoiceData.couponCode})</td>
        <td style="text-align: right; color: #22c55e;">- ${invoiceData.currency} ${discount.toLocaleString()}</td>
      </tr>
      ` : ''}
    </tbody>
  </table>

  <div class="totals">
    <p><strong>Subtotal:</strong> ${invoiceData.currency} ${subtotal.toLocaleString()}</p>
    ${discount > 0 ? `<p><strong>Discount:</strong> - ${invoiceData.currency} ${discount.toLocaleString()}</p>` : ''}
    <p class="total"><strong>Total Paid:</strong> ${invoiceData.currency} ${total.toLocaleString()}</p>
  </div>

  <div class="invoice-info" style="margin-top: 30px; background: #f8fafc; padding: 20px; border-radius: 8px;">
    <div class="invoice-info-block">
      <h3>Payment Information</h3>
      <p><strong>Method:</strong> ${invoiceData.paymentMethod}</p>
      <p><strong>Transaction ID:</strong> ${invoiceData.transactionId}</p>
      <p><strong>Verified On:</strong> ${new Date(invoiceData.verifiedAt).toLocaleDateString('en-US', { 
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
      })}</p>
    </div>
  </div>

  <div class="footer">
    <p>Thank you for your purchase!</p>
    <p>If you have any questions, please contact our support team.</p>
    <p>© ${new Date().getFullYear()} Course Platform. All rights reserved.</p>
  </div>
</body>
</html>
    `;

    console.log("Invoice HTML generated successfully");

    return new Response(JSON.stringify({ 
      success: true, 
      invoiceHtml,
      orderNumber: invoiceData.orderNumber 
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error generating invoice:", error);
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
