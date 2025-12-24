import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as OTPAuth from "https://esm.sh/otpauth@9.2.2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

interface RequestBody {
  action: "generate" | "verify" | "enable" | "disable" | "regenerate-backup";
  code?: string;
}

async function send2FAEmail(email: string, action: "enabled" | "disabled" | "backup_regenerated") {
  const subjects = {
    enabled: "Two-Factor Authentication Enabled",
    disabled: "Two-Factor Authentication Disabled",
    backup_regenerated: "Backup Codes Regenerated",
  };
  
  const messages = {
    enabled: "Two-factor authentication has been successfully enabled on your account. Your account is now more secure.",
    disabled: "Two-factor authentication has been disabled on your account. We recommend enabling it again for better security.",
    backup_regenerated: "Your backup codes have been regenerated. Please save your new backup codes in a secure location.",
  };

  try {
    await resend.emails.send({
      from: "Security <administrator@raihanraaz.me>",
      to: [email],
      subject: subjects[action],
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #f59e0b;">Security Alert</h2>
          <p style="color: #334155; font-size: 16px;">${messages[action]}</p>
          <p style="color: #64748b; font-size: 14px;">If you did not make this change, please contact support immediately.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
          <p style="color: #94a3b8; font-size: 12px;">This is an automated security notification.</p>
        </div>
      `,
    });
    console.log(`2FA email sent for action: ${action}`);
  } catch (error) {
    console.error("Failed to send 2FA email:", error);
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const { action, code }: RequestBody = await req.json();
    console.log(`2FA action: ${action} for user: ${user.id}`);

    switch (action) {
      case "generate": {
        const secret = new OTPAuth.Secret({ size: 20 });
        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin",
          label: user.email || "User",
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: secret,
        });

        const otpauthUrl = totp.toString();
        const secretBase32 = secret.base32;

        const { error: upsertError } = await supabaseAdmin
          .from("user_2fa")
          .upsert({
            user_id: user.id,
            totp_secret: secretBase32,
            is_enabled: false,
          }, { onConflict: "user_id" });

        if (upsertError) throw upsertError;

        return new Response(
          JSON.stringify({ otpauthUrl, secret: secretBase32 }),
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

        const { data: twoFaData } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret, is_enabled")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!twoFaData?.totp_secret) {
          return new Response(
            JSON.stringify({ error: "2FA not set up", valid: false }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin",
          label: user.email || "User",
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: OTPAuth.Secret.fromBase32(twoFaData.totp_secret),
        });

        const delta = totp.validate({ token: code, window: 1 });
        return new Response(
          JSON.stringify({ valid: delta !== null }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "enable": {
        if (!code) {
          return new Response(
            JSON.stringify({ error: "Verification code required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { data: twoFaData } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!twoFaData?.totp_secret) {
          return new Response(
            JSON.stringify({ error: "Generate 2FA secret first" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin",
          label: user.email || "User",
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

        const backupCodes = Array.from({ length: 8 }, () => 
          Math.random().toString(36).substring(2, 8).toUpperCase()
        );

        await supabaseAdmin
          .from("user_2fa")
          .update({ is_enabled: true, backup_codes: backupCodes })
          .eq("user_id", user.id);

        // Send email notification
        if (user.email) {
          await send2FAEmail(user.email, "enabled");
        }

        return new Response(
          JSON.stringify({ enabled: true, backupCodes }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "disable": {
        if (!code) {
          return new Response(
            JSON.stringify({ error: "Verification code required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { data: twoFaData } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!twoFaData?.totp_secret) {
          return new Response(
            JSON.stringify({ error: "2FA is not set up" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin",
          label: user.email || "User",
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

        await supabaseAdmin
          .from("user_2fa")
          .update({ is_enabled: false, totp_secret: null, backup_codes: null })
          .eq("user_id", user.id);

        // Send email notification
        if (user.email) {
          await send2FAEmail(user.email, "disabled");
        }

        return new Response(
          JSON.stringify({ disabled: true }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "regenerate-backup": {
        if (!code) {
          return new Response(
            JSON.stringify({ error: "Verification code required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { data: twoFaData } = await supabaseAdmin
          .from("user_2fa")
          .select("totp_secret, is_enabled")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!twoFaData?.totp_secret || !twoFaData.is_enabled) {
          return new Response(
            JSON.stringify({ error: "2FA must be enabled to regenerate backup codes" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const totp = new OTPAuth.TOTP({
          issuer: "RaihanUddin",
          label: user.email || "User",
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

        const newBackupCodes = Array.from({ length: 8 }, () => 
          Math.random().toString(36).substring(2, 8).toUpperCase()
        );

        await supabaseAdmin
          .from("user_2fa")
          .update({ backup_codes: newBackupCodes })
          .eq("user_id", user.id);

        // Send email notification
        if (user.email) {
          await send2FAEmail(user.email, "backup_regenerated");
        }

        return new Response(
          JSON.stringify({ success: true, backupCodes: newBackupCodes }),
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