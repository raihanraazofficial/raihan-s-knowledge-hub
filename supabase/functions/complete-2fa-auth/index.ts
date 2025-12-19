import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  pendingToken: string;
  userId: string;
  encryptedCredentials: {
    email: string;
    encrypted: string;
    key: string;
    iv: string;
  };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { pendingToken, userId, encryptedCredentials }: RequestBody = await req.json();
    
    if (!pendingToken || !userId || !encryptedCredentials) {
      return new Response(
        JSON.stringify({ error: "pendingToken, userId, and encryptedCredentials are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Completing 2FA auth for user: ${userId}`);

    // Hash the pending token
    const tokenHash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(pendingToken)
    );
    const tokenHashHex = Array.from(new Uint8Array(tokenHash))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    // Verify pending auth exists and is valid
    const { data: pendingAuth, error: fetchError } = await supabaseAdmin
      .from("pending_2fa_auth")
      .select("*")
      .eq("token_hash", tokenHashHex)
      .eq("user_id", userId)
      .eq("used", false)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (fetchError || !pendingAuth) {
      console.log(`Invalid or expired pending token for user: ${userId}`);
      return new Response(
        JSON.stringify({ error: "Session expired. Please login again.", success: false }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Decrypt the password
    const keyBytes = new Uint8Array(encryptedCredentials.key.match(/.{2}/g)!.map(b => parseInt(b, 16)));
    const ivBytes = new Uint8Array(encryptedCredentials.iv.match(/.{2}/g)!.map(b => parseInt(b, 16)));
    const encryptedBytes = new Uint8Array(encryptedCredentials.encrypted.match(/.{2}/g)!.map(b => parseInt(b, 16)));

    const key = await crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const decryptedPassword = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBytes },
      key,
      encryptedBytes
    );

    const password = new TextDecoder().decode(decryptedPassword);

    // Mark the pending auth as used
    await supabaseAdmin
      .from("pending_2fa_auth")
      .update({ used: true })
      .eq("id", pendingAuth.id);

    // Sign in the user using admin client
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.getUserById(userId);

    if (authError || !authData.user) {
      console.error("Failed to get user:", authError);
      return new Response(
        JSON.stringify({ error: "Authentication failed", success: false }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`2FA auth completed for user: ${userId}`);

    // Return success - client will sign in with the decrypted credentials
    return new Response(
      JSON.stringify({ 
        success: true,
        email: encryptedCredentials.email,
        password,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Complete 2FA auth error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage, success: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});