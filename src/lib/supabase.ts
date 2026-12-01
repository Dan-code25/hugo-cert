import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

let authClient: Pick<SupabaseClient, "auth"> | undefined;

function readSupabaseConfig(env: Record<string, unknown> = import.meta.env) {
  const rawUrl = env.VITE_SUPABASE_URL;
  const rawKey = env.VITE_SUPABASE_ANON_KEY;
  const url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  const anonKey = typeof rawKey === "string" ? rawKey.trim() : "";

  if (!url || !anonKey) {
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

  return { url: parsedUrl.href, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return readSupabaseConfig() !== null;
}

export function getSupabaseClient(): Pick<SupabaseClient, "auth"> {
  const config = readSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase Auth is not configured. Set VITE_SUPABASE_URL to a valid HTTP(S) URL and VITE_SUPABASE_ANON_KEY to a public key.",
    );
  }

  // Share one Auth client so callers use the same session and refresh lifecycle.
  if (!authClient) {
    const { auth } = createClient(config.url, config.anonKey, {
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
