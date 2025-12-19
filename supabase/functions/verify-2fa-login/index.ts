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
}

// This endpoint verifies 2FA without requiring auth (used during login flow)
serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { userId, code }: RequestBody = await req.json();
    
    if (!userId || !code) {
      return new Response(
        JSON.stringify({ error: "userId and code are required", valid: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Verifying 2FA for user: ${userId}`);

    // Get user's TOTP secret and email
    const { data: twoFaData, error: fetchError } = await supabaseAdmin
      .from("user_2fa")
      .select("totp_secret, is_enabled, backup_codes")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError) {
      console.error("Fetch error:", fetchError);
      throw fetchError;
    }

    // If no 2FA record or not enabled, no verification needed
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
      // Remove used backup code
      const updatedBackupCodes = backupCodes.filter((_: string, i: number) => i !== backupCodeIndex);
      await supabaseAdmin
        .from("user_2fa")
        .update({ backup_codes: updatedBackupCodes })
        .eq("user_id", userId);
      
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
