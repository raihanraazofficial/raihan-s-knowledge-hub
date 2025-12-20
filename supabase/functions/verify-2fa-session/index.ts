import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, deviceFingerprint, action, sessionToken } = await req.json();
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Clean up expired sessions first
    await supabase
      .from("admin_2fa_sessions")
      .delete()
      .lt("expires_at", new Date().toISOString());

    if (action === "check") {
      // Check if a valid session exists for this user and device
      if (!userId || !deviceFingerprint) {
        return new Response(JSON.stringify({ valid: false, error: "Missing parameters" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: session, error } = await supabase
        .from("admin_2fa_sessions")
        .select("*")
        .eq("user_id", userId)
        .eq("device_fingerprint", deviceFingerprint)
        .eq("is_valid", true)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (error) {
        console.error("Error checking 2FA session:", error);
        return new Response(JSON.stringify({ valid: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const isValid = !!session;
      console.log(`2FA session check for user ${userId}: ${isValid ? "VALID" : "NOT FOUND/EXPIRED"}`);

      return new Response(JSON.stringify({ 
        valid: isValid,
        expiresAt: session?.expires_at 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "create") {
      // Create a new 2FA session after successful verification
      if (!userId || !deviceFingerprint) {
        return new Response(JSON.stringify({ success: false, error: "Missing parameters" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Invalidate any existing sessions for this user/device
      await supabase
        .from("admin_2fa_sessions")
        .update({ is_valid: false })
        .eq("user_id", userId)
        .eq("device_fingerprint", deviceFingerprint);

      // Generate a secure session token
      const newSessionToken = crypto.randomUUID() + "-" + crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(); // 12 hours

      const { data: newSession, error } = await supabase
        .from("admin_2fa_sessions")
        .insert({
          user_id: userId,
          session_token: newSessionToken,
          device_fingerprint: deviceFingerprint,
          expires_at: expiresAt,
          is_valid: true
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating 2FA session:", error);
        return new Response(JSON.stringify({ success: false, error: "Failed to create session" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      console.log(`Created 2FA session for user ${userId}, expires at ${expiresAt}`);

      return new Response(JSON.stringify({ 
        success: true,
        sessionToken: newSessionToken,
        expiresAt: expiresAt
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "invalidate") {
      // Invalidate a session (logout)
      if (!userId) {
        return new Response(JSON.stringify({ success: false, error: "Missing userId" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error } = await supabase
        .from("admin_2fa_sessions")
        .update({ is_valid: false })
        .eq("user_id", userId);

      if (error) {
        console.error("Error invalidating 2FA session:", error);
        return new Response(JSON.stringify({ success: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      console.log(`Invalidated all 2FA sessions for user ${userId}`);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("verify-2fa-session error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
