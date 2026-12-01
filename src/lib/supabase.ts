import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

let authClient: Pick<SupabaseClient, "auth"> | undefined;

function readSupabaseConfig(env: Record<string, unknown> = import.meta.env) {
  const rawUrl = env.VITE_SUPABASE_URL;
  const rawPublishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const rawAnonKey = env.VITE_SUPABASE_ANON_KEY;
  const url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  const publishableKey =
    typeof rawPublishableKey === "string" ? rawPublishableKey.trim() : "";
  const anonKey = typeof rawAnonKey === "string" ? rawAnonKey.trim() : "";
  const publicKey = publishableKey || anonKey;

  if (!url || !publicKey || publicKey.startsWith("sb_secret_")) {
    return null;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return null;
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return null;
  }

  return { url: parsedUrl.href, publicKey };
}

export function isSupabaseConfigured(): boolean {
  return readSupabaseConfig() !== null;
}

export function getSupabaseClient(): Pick<SupabaseClient, "auth"> {
  const config = readSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase Auth is not configured. Set VITE_SUPABASE_URL to a valid HTTP(S) URL and set VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) to a public key.",
    );
  }

  // Share one Auth client so callers use the same session and refresh lifecycle.
  if (!authClient) {
    const { auth } = createClient(config.url, config.publicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    authClient = { auth };
  }

  return authClient;
}
