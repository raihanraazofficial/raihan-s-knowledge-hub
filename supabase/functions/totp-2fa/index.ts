import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as OTPAuth from "https://esm.sh/otpauth@9.2.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  action: "generate" | "verify" | "enable" | "disable";
  code?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Get user from auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create client with user's token to get user info
    const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      console.error("Auth error:", userError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create admin client for database operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { action, code }: RequestBody = await req.json();
    console.log(`2FA action: ${action} for user: ${user.id}`);

    switch (action) {
      case "generate": {
        // Generate new TOTP secret
        const secret = new OTPAuth.Secret({ size: 20 });
        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin Admin",
          label: user.email || "Admin",
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: secret,
        });

        const otpauthUrl = totp.toString();
        const secretBase32 = secret.base32;

        // Store secret (not enabled yet)
        const { error: upsertError } = await supabaseAdmin
          .from("user_2fa")
          .upsert({
            user_id: user.id,
            totp_secret: secretBase32,
            is_enabled: false,
          }, { onConflict: "user_id" });

        if (upsertError) {
          console.error("Upsert error:", upsertError);
          throw upsertError;
        }

        console.log("Generated TOTP secret for user:", user.id);
        return new Response(
          JSON.stringify({ 
            otpauthUrl, 
            secret: secretBase32,
            message: "Scan QR code with authenticator app" 
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "verify": {
        if (!code) {
          return new Response(
            JSON.stringify({ error: "Code is required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get user's TOTP secret
        const { data: twoFaData, error: fetchError } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret, is_enabled")
          .eq("user_id", user.id)
          .maybeSingle();

        if (fetchError) {
          console.error("Fetch error:", fetchError);
          throw fetchError;
        }

        if (!twoFaData?.totp_secret) {
          return new Response(
            JSON.stringify({ error: "2FA not set up", valid: false }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin Admin",
          label: user.email || "Admin",
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: OTPAuth.Secret.fromBase32(twoFaData.totp_secret),
        });

        // Validate with a window of 1 (allows 1 period before/after)
        const delta = totp.validate({ token: code, window: 1 });
        const isValid = delta !== null;

        console.log(`TOTP verification for user ${user.id}: ${isValid}`);
        return new Response(
          JSON.stringify({ valid: isValid }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "enable": {
        if (!code) {
          return new Response(
            JSON.stringify({ error: "Verification code required to enable 2FA" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get user's TOTP secret
        const { data: twoFaData, error: fetchError } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret")
          .eq("user_id", user.id)
          .maybeSingle();

        if (fetchError || !twoFaData?.totp_secret) {
          return new Response(
            JSON.stringify({ error: "Generate 2FA secret first" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Verify the code first
        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin Admin",
          label: user.email || "Admin",
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: OTPAuth.Secret.fromBase32(twoFaData.totp_secret),
        });

        const delta = totp.validate({ token: code, window: 1 });
        if (delta === null) {
          return new Response(
            JSON.stringify({ error: "Invalid verification code", enabled: false }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Generate backup codes
        const backupCodes = Array.from({ length: 8 }, () => 
          Math.random().toString(36).substring(2, 8).toUpperCase()
        );

        // Enable 2FA
        const { error: updateError } = await supabaseAdmin
          .from("user_2fa")
          .update({ 
            is_enabled: true,
            backup_codes: backupCodes,
          })
          .eq("user_id", user.id);

        if (updateError) {
          console.error("Update error:", updateError);
          throw updateError;
        }

        console.log("2FA enabled for user:", user.id);
        return new Response(
          JSON.stringify({ 
            enabled: true, 
            backupCodes,
            message: "2FA has been enabled successfully" 
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "disable": {
        if (!code) {
          return new Response(
            JSON.stringify({ error: "Verification code required to disable 2FA" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get user's TOTP secret
        const { data: twoFaData, error: fetchError } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret")
          .eq("user_id", user.id)
          .maybeSingle();

        if (fetchError || !twoFaData?.totp_secret) {
          return new Response(
            JSON.stringify({ error: "2FA is not set up" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Verify the code first
        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin Admin",
          label: user.email || "Admin",
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: OTPAuth.Secret.fromBase32(twoFaData.totp_secret),
        });

        const delta = totp.validate({ token: code, window: 1 });
        if (delta === null) {
          return new Response(
            JSON.stringify({ error: "Invalid verification code" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Disable 2FA
        const { error: updateError } = await supabaseAdmin
          .from("user_2fa")
          .update({ 
            is_enabled: false,
            totp_secret: null,
            backup_codes: null,
          })
          .eq("user_id", user.id);

        if (updateError) {
          console.error("Update error:", updateError);
          throw updateError;
        }

        console.log("2FA disabled for user:", user.id);
        return new Response(
          JSON.stringify({ disabled: true, message: "2FA has been disabled" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error: unknown) {
    console.error("2FA error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
