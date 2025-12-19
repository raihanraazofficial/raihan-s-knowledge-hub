import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as OTPAuth from "https://esm.sh/otpauth@9.2.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  userId: string;
  code: string;
  pendingToken?: string;
}

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes

// Get client IP from request headers
function getClientIP(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
         req.headers.get("x-real-ip") || 
         "unknown";
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const clientIP = getClientIP(req);
    const { userId, code, pendingToken }: RequestBody = await req.json();
    
    if (!userId || !code) {
      return new Response(
        JSON.stringify({ error: "userId and code are required", valid: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Verifying 2FA for user: ${userId} from IP: ${clientIP}`);

    // Check rate limiting
    const { data: rateLimit } = await supabaseAdmin
      .from("verification_rate_limits")
      .select("attempts, window_start")
      .eq("ip_address", clientIP)
      .eq("action_type", "admin_2fa")
      .maybeSingle();

    if (rateLimit) {
      const windowAge = Date.now() - new Date(rateLimit.window_start).getTime();
      
      if (rateLimit.attempts >= MAX_ATTEMPTS && windowAge < LOCKOUT_DURATION_MS) {
        const remainingTime = Math.ceil((LOCKOUT_DURATION_MS - windowAge) / 1000 / 60);
        console.log(`Rate limit exceeded for IP: ${clientIP}`);
        return new Response(
          JSON.stringify({ 
            error: `Too many failed attempts. Try again in ${remainingTime} minutes.`, 
            valid: false,
            rateLimited: true 
          }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      // Reset if window expired
      if (windowAge >= LOCKOUT_DURATION_MS) {
        await supabaseAdmin
          .from("verification_rate_limits")
          .delete()
          .eq("ip_address", clientIP)
          .eq("action_type", "admin_2fa");
      }
    }

    // Verify pending token if provided
    if (pendingToken) {
      const tokenHash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(pendingToken)
      );
      const tokenHashHex = Array.from(new Uint8Array(tokenHash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      const { data: pendingAuth } = await supabaseAdmin
        .from("pending_2fa_auth")
        .select("*")
        .eq("token_hash", tokenHashHex)
        .eq("user_id", userId)
        .eq("used", false)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (!pendingAuth) {
        console.log(`Invalid or expired pending token for user: ${userId}`);
        return new Response(
          JSON.stringify({ error: "Session expired. Please login again.", valid: false }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Get user's TOTP secret
    const { data: twoFaData, error: fetchError } = await supabaseAdmin
      .from("user_2fa")
      .select("totp_secret, is_enabled, backup_codes")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError) {
      console.error("Fetch error:", fetchError);
      throw fetchError;
    }

    if (!twoFaData || !twoFaData.is_enabled || !twoFaData.totp_secret) {
      return new Response(
        JSON.stringify({ valid: true, twoFaRequired: false }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if it's a backup code
    const backupCodes = twoFaData.backup_codes || [];
    const backupCodeIndex = backupCodes.indexOf(code.toUpperCase());
    
    if (backupCodeIndex !== -1) {
      const updatedBackupCodes = backupCodes.filter((_: string, i: number) => i !== backupCodeIndex);
      await supabaseAdmin
        .from("user_2fa")
        .update({ backup_codes: updatedBackupCodes })
        .eq("user_id", userId);
      
      // Clear rate limit on success
      await supabaseAdmin
        .from("verification_rate_limits")
        .delete()
        .eq("ip_address", clientIP)
        .eq("action_type", "admin_2fa");

      // Mark pending token as used
      if (pendingToken) {
        const tokenHash = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(pendingToken)
        );
        const tokenHashHex = Array.from(new Uint8Array(tokenHash))
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");
        
        await supabaseAdmin
          .from("pending_2fa_auth")
          .update({ used: true })
          .eq("token_hash", tokenHashHex);
      }
      
      console.log(`Backup code used for user: ${userId}`);
      return new Response(
        JSON.stringify({ valid: true, usedBackupCode: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify TOTP code
    const { data: profileData } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .maybeSingle();

    const totp = new OTPAuth.TOTP({
      issuer: "RaihanUddin Admin",
      label: profileData?.email || "Admin",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(twoFaData.totp_secret),
    });

    const delta = totp.validate({ token: code, window: 1 });
    const isValid = delta !== null;

    if (!isValid) {
      // Increment rate limit
      const currentAttempts = rateLimit?.attempts || 0;
      
      if (rateLimit && Date.now() - new Date(rateLimit.window_start).getTime() < LOCKOUT_DURATION_MS) {
        await supabaseAdmin
          .from("verification_rate_limits")
          .update({ attempts: currentAttempts + 1 })
          .eq("ip_address", clientIP)
          .eq("action_type", "admin_2fa");
      } else {
        await supabaseAdmin
          .from("verification_rate_limits")
          .upsert({
            ip_address: clientIP,
            action_type: "admin_2fa",
            attempts: 1,
            window_start: new Date().toISOString(),
            user_id: userId
          }, { onConflict: "ip_address" });
      }
      
      console.log(`Failed 2FA attempt for user: ${userId}, attempts: ${currentAttempts + 1}`);
    } else {
      // Clear rate limit on success
      await supabaseAdmin
        .from("verification_rate_limits")
        .delete()
        .eq("ip_address", clientIP)
        .eq("action_type", "admin_2fa");

      // Mark pending token as used
      if (pendingToken) {
        const tokenHash = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(pendingToken)
        );
        const tokenHashHex = Array.from(new Uint8Array(tokenHash))
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");
        
        await supabaseAdmin
          .from("pending_2fa_auth")
          .update({ used: true })
          .eq("token_hash", tokenHashHex);
      }
    }

    console.log(`2FA verification result for ${userId}: ${isValid}`);
    return new Response(
      JSON.stringify({ valid: isValid, twoFaRequired: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("2FA verify error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage, valid: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});