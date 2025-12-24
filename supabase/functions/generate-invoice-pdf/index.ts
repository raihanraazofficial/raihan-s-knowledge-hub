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
  originalAmount?: number;
  currency: string;
  paymentMethod: string;
  transactionId: string;
  paymentPhone?: string;
  orderDate: string;
  status: 'pending' | 'verified' | 'rejected';
  verifiedAt?: string;
  discountAmount?: number;
  couponCode?: string;
  shippingAddress?: string;
  billingAddress?: string;
  billingName?: string;
  billingPhone?: string;
  // Delivery info
  isPhysicalProduct?: boolean;
  deliveryCharge?: number;
  courierName?: string;
  deliveryZone?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const invoiceData: InvoiceData = await req.json();
    console.log("Generating invoice for order:", invoiceData.orderNumber, "Status:", invoiceData.status);

    const invoiceDate = new Date(invoiceData.orderDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const deliveryCharge = invoiceData.deliveryCharge || 0;
    const subtotal = invoiceData.originalAmount || (invoiceData.amount - deliveryCharge + (invoiceData.discountAmount || 0));
    const discount = invoiceData.discountAmount || 0;
    const total = invoiceData.amount;
    const isPending = invoiceData.status === 'pending' || !invoiceData.status;
    const isVerified = invoiceData.status === 'verified';

    // Status styling - default to pending if status is undefined
    const statusColor = isVerified ? '#22c55e' : isPending ? '#f59e0b' : '#ef4444';
    const statusText = isVerified ? 'PAYMENT COMPLETED & VERIFIED' : isPending ? 'PENDING PAYMENT' : 'REJECTED';
    const statusBg = isVerified ? '#dcfce7' : isPending ? '#fef3c7' : '#fee2e2';

    // Generate HTML invoice
    const invoiceHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Invoice - ${invoiceData.orderNumber}</title>
  <style>
    * { box-sizing: border-box; }
    body { 
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
      max-width: 800px; 
      margin: 0 auto; 
      padding: 40px; 
      color: #1e293b; 
      background: #fff;
    }
    .watermark {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
      font-size: 100px;
      font-weight: bold;
      color: ${isPending ? 'rgba(245, 158, 11, 0.08)' : 'rgba(34, 197, 94, 0.06)'};
      pointer-events: none;
      z-index: -1;
      white-space: nowrap;
    }
    .header { 
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #f59e0b; 
      padding-bottom: 20px; 
      margin-bottom: 30px; 
    }
    .header-left h1 { 
      color: #f59e0b; 
      margin: 0; 
      font-size: 36px;
      letter-spacing: 2px;
    }
    .header-left p { 
      color: #64748b; 
      margin: 8px 0 0; 
      font-size: 14px;
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      background: ${statusBg};
      color: ${statusColor};
      border: 2px solid ${statusColor};
      border-radius: 8px;
      font-weight: bold;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .status-dot {
      width: 10px;
      height: 10px;
      background: ${statusColor};
      border-radius: 50%;
      animation: ${isPending ? 'pulse 2s infinite' : 'none'};
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .invoice-info { 
      display: flex; 
      justify-content: space-between; 
      margin-bottom: 30px; 
      gap: 40px;
    }
    .invoice-info-block { 
      flex: 1; 
    }
    .invoice-info-block h3 { 
      color: #f59e0b; 
      margin-bottom: 12px; 
      font-size: 12px; 
      text-transform: uppercase; 
      letter-spacing: 1px;
      border-bottom: 2px solid #fef3c7;
      padding-bottom: 8px;
    }
    .invoice-info-block p { 
      margin: 6px 0; 
      font-size: 14px; 
      color: #475569;
    }
    .invoice-info-block p strong {
      color: #1e293b;
    }
    table { 
      width: 100%; 
      border-collapse: collapse; 
      margin: 30px 0; 
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }
    th { 
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%); 
      color: white; 
      padding: 16px; 
      text-align: left; 
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    td { 
      padding: 16px; 
      border-bottom: 1px solid #e2e8f0; 
      background: #f8fafc;
    }
    tr:last-child td {
      border-bottom: none;
    }
    .totals { 
      background: #f8fafc;
      border-radius: 8px;
      padding: 20px;
      margin-top: 20px; 
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .totals-row:last-child {
      border-bottom: none;
      padding-top: 16px;
      margin-top: 8px;
      border-top: 2px solid #f59e0b;
    }
    .totals-row.total span:last-child { 
      font-size: 24px; 
      font-weight: bold; 
      color: #f59e0b; 
    }
    .delivery-info {
      margin-top: 20px;
      background: linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%);
      padding: 20px;
      border-radius: 12px;
      border: 1px solid #93c5fd;
    }
    .delivery-info h3 {
      color: #1e40af;
      margin: 0 0 12px 0;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .delivery-info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .delivery-info-item {
      padding: 8px 0;
    }
    .delivery-info-item label {
      font-size: 11px;
      color: #1e40af;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .delivery-info-item p {
      margin: 4px 0 0;
      font-weight: 600;
      color: #1e3a8a;
    }
    .payment-info {
      margin-top: 30px; 
      background: linear-gradient(135deg, #fef3c7 0%, #fef9e7 100%); 
      padding: 24px; 
      border-radius: 12px;
      border: 1px solid #fcd34d;
    }
    .payment-info h3 {
      color: #92400e;
      margin: 0 0 16px 0;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .payment-info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .payment-info-item {
      padding: 8px 0;
    }
    .payment-info-item label {
      font-size: 11px;
      color: #92400e;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .payment-info-item p {
      margin: 4px 0 0;
      font-weight: 600;
      color: #78350f;
    }
    ${isPending ? `
    .pending-notice {
      background: linear-gradient(135deg, #fef3c7 0%, #fff7ed 100%);
      border: 2px dashed #f59e0b;
      border-radius: 12px;
      padding: 24px;
      margin: 30px 0;
      text-align: center;
    }
    .pending-notice h4 {
      color: #92400e;
      margin: 0 0 12px;
      font-size: 18px;
    }
    .pending-notice p {
      color: #78350f;
      margin: 0;
      font-size: 14px;
    }
    .pending-notice .payment-numbers {
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid #fcd34d;
    }
    .pending-notice .payment-numbers p {
      margin: 4px 0;
      font-family: monospace;
      font-size: 13px;
    }
    ` : ''}
    ${isVerified ? `
    .verified-notice {
      background: linear-gradient(135deg, #dcfce7 0%, #f0fdf4 100%);
      border: 2px solid #22c55e;
      border-radius: 12px;
      padding: 24px;
      margin: 30px 0;
      text-align: center;
    }
    .verified-notice h4 {
      color: #166534;
      margin: 0 0 8px;
      font-size: 18px;
    }
    .verified-notice p {
      color: #15803d;
      margin: 0;
      font-size: 14px;
    }
    ` : ''}
    .footer { 
      text-align: center; 
      margin-top: 50px; 
      padding-top: 20px; 
      border-top: 2px solid #e2e8f0; 
      color: #64748b; 
      font-size: 12px; 
    }
    .footer p {
      margin: 8px 0;
    }
    @media print {
      body { padding: 20px; }
      .watermark { display: block; }
    }
  </style>
</head>
<body>
  <div class="watermark">${isPending ? 'PENDING' : 'PAID'}</div>
  
  <div class="header">
    <div class="header-left" style="display: flex; align-items: center; gap: 16px;">
      <img src="https://raihanraaz.me/logo.ico" alt="RR Academy" style="height: 50px; width: 50px; border-radius: 50%; object-fit: cover;">
      <div>
        <h1>INVOICE</h1>
        <p>Raihan Raaz - Courses & Products</p>
      </div>
    </div>
    <div class="status-badge">
      <span class="status-dot"></span>
      ${statusText}
    </div>
  </div>

  <div class="invoice-info">
    <div class="invoice-info-block">
      <h3>Bill To</h3>
      <p><strong>${invoiceData.billingName || invoiceData.customerName}</strong></p>
      <p>${invoiceData.customerEmail}</p>
      <p>📞 ${invoiceData.billingPhone || invoiceData.customerPhone}</p>
      ${invoiceData.billingAddress ? `<p style="margin-top: 8px; font-size: 13px; line-height: 1.5;">📍 ${invoiceData.billingAddress}</p>` : ''}
    </div>
    ${invoiceData.shippingAddress ? `
    <div class="invoice-info-block">
      <h3>Ship To</h3>
      <p><strong>${invoiceData.customerName}</strong></p>
      <p>📞 ${invoiceData.customerPhone}</p>
      <p style="margin-top: 8px; font-size: 13px; line-height: 1.5;">📍 ${invoiceData.shippingAddress}</p>
    </div>
    ` : ''}
    <div class="invoice-info-block" style="text-align: right;">
      <h3>Invoice Details</h3>
      <p><strong>Invoice #:</strong> ${invoiceData.orderNumber}</p>
      <p><strong>Date:</strong> ${invoiceDate}</p>
      <p><strong>Type:</strong> ${invoiceData.productType.charAt(0).toUpperCase() + invoiceData.productType.slice(1)}</p>
    </div>
  </div>

  ${isPending ? `
  <div class="pending-notice">
    <h4>⏳ Payment Verification Pending</h4>
    <p>Your payment is being verified. This invoice will be updated once payment is confirmed.</p>
    <div class="payment-numbers">
      <p><strong>bKash/Nagad:</strong> 01970736970 (Personal)</p>
      <p><strong>Rocket:</strong> 019707369709 (Personal)</p>
    </div>
  </div>
  ` : ''}

  ${isVerified ? `
  <div class="verified-notice">
    <h4>✓ Payment Verified Successfully</h4>
    <p>Verified on: ${invoiceData.verifiedAt ? new Date(invoiceData.verifiedAt).toLocaleDateString('en-US', { 
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    }) : 'N/A'}</p>
  </div>
  ` : ''}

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
        <td colspan="2" style="color: #22c55e;">
          <span style="background: #dcfce7; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
            🎟 Coupon: ${invoiceData.couponCode}
          </span>
        </td>
        <td style="text-align: right; color: #22c55e; font-weight: bold;">- ${invoiceData.currency} ${discount.toLocaleString()}</td>
      </tr>
      ` : ''}
      ${deliveryCharge > 0 ? `
      <tr>
        <td colspan="2" style="color: #3b82f6;">
          <span style="background: #dbeafe; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
            🚚 Delivery (${invoiceData.courierName || 'Courier'} - ${invoiceData.deliveryZone || 'Standard'})
          </span>
        </td>
        <td style="text-align: right; color: #3b82f6; font-weight: bold;">+ ${invoiceData.currency} ${deliveryCharge.toLocaleString()}</td>
      </tr>
      ` : ''}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row">
      <span>Subtotal</span>
      <span>${invoiceData.currency} ${subtotal.toLocaleString()}</span>
    </div>
    ${discount > 0 ? `
    <div class="totals-row" style="color: #22c55e;">
      <span>Discount</span>
      <span>- ${invoiceData.currency} ${discount.toLocaleString()}</span>
    </div>
    ` : ''}
    ${deliveryCharge > 0 ? `
    <div class="totals-row" style="color: #3b82f6;">
      <span>Delivery Charge</span>
      <span>+ ${invoiceData.currency} ${deliveryCharge.toLocaleString()}</span>
    </div>
    ` : ''}
    <div class="totals-row total">
      <span style="font-size: 18px; font-weight: 600;">${isPending ? 'Amount Due' : 'Total Paid'}</span>
      <span>${invoiceData.currency} ${total.toLocaleString()}</span>
    </div>
  </div>

  ${invoiceData.isPhysicalProduct && invoiceData.courierName ? `
  <div class="delivery-info">
    <h3>🚚 Delivery Information</h3>
    <div class="delivery-info-grid">
      <div class="delivery-info-item">
        <label>Courier Service</label>
        <p>${invoiceData.courierName}</p>
      </div>
      <div class="delivery-info-item">
        <label>Delivery Zone</label>
        <p>${invoiceData.deliveryZone || 'Standard'}</p>
      </div>
      <div class="delivery-info-item">
        <label>Delivery Charge</label>
        <p>${invoiceData.currency} ${deliveryCharge.toLocaleString()}</p>
      </div>
      <div class="delivery-info-item">
        <label>Shipment Status</label>
        <p style="color: #f59e0b;">Pending Shipment</p>
      </div>
    </div>
  </div>
  ` : ''}

  <div class="payment-info">
    <h3>Payment Information</h3>
    <div class="payment-info-grid">
      <div class="payment-info-item">
        <label>Payment Method</label>
        <p>${invoiceData.paymentMethod.toUpperCase()}</p>
      </div>
      <div class="payment-info-item">
        <label>Transaction ID</label>
        <p>${invoiceData.transactionId || 'Pending'}</p>
      </div>
      ${invoiceData.paymentPhone ? `
      <div class="payment-info-item">
        <label>Payment From</label>
        <p>${invoiceData.paymentPhone}</p>
      </div>
      ` : ''}
      <div class="payment-info-item">
        <label>Status</label>
        <p style="color: ${statusColor};">${statusText}</p>
      </div>
    </div>
  </div>

  <div class="footer">
    <p><strong>Thank you for your ${isPending ? 'order' : 'purchase'}!</strong></p>
    <p>If you have any questions, please contact us via WhatsApp: +8801970736970</p>
    <p>© ${new Date().getFullYear()} Raihan Raaz. All rights reserved.</p>
  </div>
</body>
</html>
    `;

    console.log("Invoice HTML generated successfully for order:", invoiceData.orderNumber);

    return new Response(JSON.stringify({ 
      success: true, 
      invoiceHtml,
      orderNumber: invoiceData.orderNumber,
      status: invoiceData.status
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
