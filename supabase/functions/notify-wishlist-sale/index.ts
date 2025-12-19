import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WishlistSaleRequest {
  course_id: string;
  old_price: number;
  new_price: number;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { course_id, old_price, new_price }: WishlistSaleRequest = await req.json();

    if (!course_id || old_price === undefined || new_price === undefined) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: course_id, old_price, new_price" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Only notify if price decreased
    if (new_price >= old_price) {
      return new Response(
        JSON.stringify({ message: "Price did not decrease, no notifications sent" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log(`Course ${course_id} price dropped from ${old_price} to ${new_price}`);

    // Get course details
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('id, title, slug, featured_image')
      .eq('id', course_id)
      .single();

    if (courseError || !course) {
      console.error("Course not found:", courseError);
      return new Response(
        JSON.stringify({ error: "Course not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get all users who have this course in their wishlist
    const { data: wishlistUsers, error: wishlistError } = await supabase
      .from('wishlist')
      .select('user_id')
      .eq('course_id', course_id);

    if (wishlistError) {
      console.error("Error fetching wishlist users:", wishlistError);
      throw wishlistError;
    }

    if (!wishlistUsers || wishlistUsers.length === 0) {
      return new Response(
        JSON.stringify({ message: "No users have this course in their wishlist" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get user emails from profiles
    const userIds = wishlistUsers.map(w => w.user_id);
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .in('id', userIds);

    if (profilesError) {
      console.error("Error fetching profiles:", profilesError);
      throw profilesError;
    }

    const emailsSent: string[] = [];
    const errors: string[] = [];
    const discount = Math.round(((old_price - new_price) / old_price) * 100);

    for (const profile of profiles || []) {
      if (!profile.email) continue;

      try {
        await resend.emails.send({
          from: "Course Platform <onboarding@resend.dev>",
          to: [profile.email],
          subject: `🎉 Price Drop Alert! ${course.title} is now ${discount}% off!`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #dc2626 0%, #f59e0b 100%); color: white; padding: 20px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="margin: 0; font-size: 28px;">🔥 PRICE DROP ALERT!</h1>
                <p style="margin: 10px 0 0 0; font-size: 18px;">A course on your wishlist is now on sale!</p>
              </div>
              
              <div style="background: #1e293b; padding: 20px; color: white;">
                ${course.featured_image ? `
                  <img src="${course.featured_image}" alt="${course.title}" style="width: 100%; border-radius: 8px; margin-bottom: 15px;" />
                ` : ''}
                
                <h2 style="margin: 0 0 15px 0; color: #f59e0b;">${course.title}</h2>
                
                <div style="display: flex; align-items: center; gap: 15px; margin: 20px 0;">
                  <span style="font-size: 32px; font-weight: bold; color: #22c55e;">৳${new_price}</span>
                  <span style="font-size: 20px; color: #94a3b8; text-decoration: line-through;">৳${old_price}</span>
                  <span style="background: #dc2626; color: white; padding: 5px 10px; border-radius: 20px; font-weight: bold;">
                    ${discount}% OFF
                  </span>
                </div>
              </div>

              <div style="background: #fef3c7; padding: 15px; margin: 0;">
                <p style="margin: 0; color: #92400e; font-weight: bold;">⏰ Limited Time Offer!</p>
                <p style="margin: 5px 0 0 0; color: #78350f;">Grab this deal before the price goes back up!</p>
              </div>

              <div style="padding: 20px; text-align: center; background: #f1f5f9;">
                <a href="${supabaseUrl.replace('.supabase.co', '.lovable.app')}/courses/${course.slug}" 
                   style="background: #f59e0b; color: #1e293b; padding: 15px 40px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 18px; display: inline-block;">
                  Enroll Now & Save ৳${old_price - new_price}!
                </a>
              </div>

              <p style="color: #6b7280; font-size: 12px; margin-top: 20px; text-align: center;">
                You're receiving this because "${course.title}" is on your wishlist.<br>
                <a href="${supabaseUrl.replace('.supabase.co', '.lovable.app')}/wishlist" style="color: #6b7280;">Manage your wishlist</a>
              </p>
            </div>
          `,
        });

        emailsSent.push(profile.email);
        console.log(`Sent sale notification to ${profile.email}`);
      } catch (emailError: any) {
        console.error(`Failed to send email to ${profile.email}:`, emailError);
        errors.push(`${profile.email}: ${emailError.message}`);
      }
    }

    const result = {
      success: true,
      course_id,
      course_title: course.title,
      old_price,
      new_price,
      discount_percent: discount,
      users_notified: emailsSent.length,
      emailsSent,
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Wishlist sale notification job completed:", result);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in notify-wishlist-sale:", error);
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
