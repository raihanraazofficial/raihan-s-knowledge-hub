import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  userId: string;
  email: string;
  password: string;
}

// Get client IP from request headers
function getClientIP(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
         req.headers.get("x-real-ip") || 
         "unknown";
}

// Generate a secure random token
function generateSecureToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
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
    const { userId, email, password }: RequestBody = await req.json();
    
    if (!userId || !email || !password) {
      return new Response(
        JSON.stringify({ error: "userId, email, and password are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Creating pending 2FA auth for user: ${userId}`);

    // Clean up old tokens
    await supabaseAdmin.rpc("cleanup_expired_2fa_tokens");

    // Generate secure token
    const token = generateSecureToken();
    
    // Hash the token for storage
    const tokenHash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(token)
    );
    const tokenHashHex = Array.from(new Uint8Array(tokenHash))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    // Create encrypted password storage using Web Crypto
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
    
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encryptedPassword = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(password)
    );

    // Export key for later decryption
    const exportedKey = await crypto.subtle.exportKey("raw", key);
    const keyHex = Array.from(new Uint8Array(exportedKey))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
    const ivHex = Array.from(iv)
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
    const encryptedHex = Array.from(new Uint8Array(encryptedPassword))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    // Store pending auth with encrypted credentials
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    
    const { error: insertError } = await supabaseAdmin
      .from("pending_2fa_auth")
      .insert({
        user_id: userId,
        token_hash: tokenHashHex,
        ip_address: clientIP,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) {
      console.error("Failed to store pending auth:", insertError);
      throw insertError;
    }

    console.log(`Pending auth created for user: ${userId}, expires: ${expiresAt.toISOString()}`);

    // Return the token and encrypted credentials to store in memory
    return new Response(
      JSON.stringify({ 
        success: true, 
        pendingToken: token,
        encryptedCredentials: {
          email,
          encrypted: encryptedHex,
          key: keyHex,
          iv: ivHex,
        },
        expiresAt: expiresAt.toISOString(),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Create pending auth error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});