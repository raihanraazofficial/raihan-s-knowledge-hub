import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    console.log("Checking for expiring coupons...");

    // Get saved coupons where the coupon expires within 3 days and we haven't notified yet
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const oneDayFromNow = new Date();
    oneDayFromNow.setDate(oneDayFromNow.getDate() + 1);

    // Get saved coupons with their user and coupon details
    const { data: savedCoupons, error: scError } = await supabase
      .from('saved_coupons')
      .select(`
        id,
        user_id,
        coupon_id,
        coupons (
          id,
          code,
          discount_type,
          discount_value,
          valid_until
        )
      `);

    if (scError) {
      console.error("Error fetching saved coupons:", scError);
      throw scError;
    }

    console.log(`Found ${savedCoupons?.length || 0} saved coupons to check`);

    const notificationsSent: string[] = [];

    for (const saved of savedCoupons || []) {
      const coupon = saved.coupons as any;
      if (!coupon?.valid_until) continue;

      const expiryDate = new Date(coupon.valid_until);
      const now = new Date();

      // Skip if already expired
      if (expiryDate < now) continue;

      // Determine notification type
      let notificationType: string | null = null;
      if (expiryDate <= oneDayFromNow) {
        notificationType = '1_day';
      } else if (expiryDate <= threeDaysFromNow) {
        notificationType = '3_day';
      }

      if (!notificationType) continue;

      // Check if we already sent this notification
      const { data: existing } = await supabase
        .from('coupon_expiry_notifications')
        .select('id')
        .eq('user_id', saved.user_id)
        .eq('coupon_id', saved.coupon_id)
        .eq('notification_type', notificationType)
        .maybeSingle();

      if (existing) {
        console.log(`Already notified user ${saved.user_id} for coupon ${coupon.code} (${notificationType})`);
        continue;
      }

      // Get user email
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', saved.user_id)
        .single();

      if (!profile?.email) continue;

      const discountText = coupon.discount_type === 'percentage' 
        ? `${coupon.discount_value}% off` 
        : `৳${coupon.discount_value} off`;

      const daysText = notificationType === '1_day' ? 'tomorrow' : 'in 3 days';

      // Send email
      try {
        await resend.emails.send({
          from: "Coupons <onboarding@resend.dev>",
          to: [profile.email],
          subject: `⚠️ Your coupon ${coupon.code} expires ${daysText}!`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0f172a; color: #e2e8f0;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #f59e0b; margin: 0;">Don't Miss Out!</h1>
              </div>
              
              <div style="background: #1e293b; padding: 20px; border-radius: 8px; margin-bottom: 20px; text-align: center;">
                <h2 style="color: #f59e0b; margin: 0 0 10px 0;">${coupon.code}</h2>
                <p style="font-size: 24px; color: #10b981; margin: 0;">${discountText}</p>
              </div>

              <p style="text-align: center;">
                Hey ${profile.full_name || 'there'}! Your saved coupon expires ${daysText}.
              </p>

              <div style="text-align: center; margin: 30px 0;">
                <a href="${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app')}/cart-checkout?coupon=${coupon.code}" 
                   style="background: #f59e0b; color: #0f172a; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                  Use Coupon Now
                </a>
              </div>

              <p style="color: #64748b; text-align: center; font-size: 12px;">
                This coupon expires on ${new Date(coupon.valid_until).toLocaleDateString()}
              </p>
            </div>
          `,
        });

        // Record that we sent this notification
        await supabase
          .from('coupon_expiry_notifications')
          .insert({
            user_id: saved.user_id,
            coupon_id: saved.coupon_id,
            notification_type: notificationType,
          });

        notificationsSent.push(`${profile.email} - ${coupon.code} (${notificationType})`);
        console.log(`Sent expiry notification to ${profile.email} for coupon ${coupon.code}`);
      } catch (emailError) {
        console.error(`Failed to send email to ${profile.email}:`, emailError);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Sent ${notificationsSent.length} notifications`,
        notifications: notificationsSent 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Coupon expiry check error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});