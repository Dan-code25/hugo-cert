import { afterEach, beforeEach, expect, it, vi } from "vitest";

const projectUrl = "https://test-project.supabase.co";
const anonKey = "test-public-anon-key";
const publishableKey = "sb_publishable_test_public_key";
const configurationError =
  "Supabase Auth is not configured. Set VITE_SUPABASE_URL to a valid HTTP(S) URL and set VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) to a public key.";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", undefined);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("loads the module with no Supabase environment variables", async () => {
  await expect(import("@/lib/supabase")).resolves.toBeDefined();
});

it.each([
  ["missing URL", undefined, publishableKey, anonKey],
  ["missing keys", projectUrl, undefined, undefined],
  ["whitespace-only URL", " \t ", publishableKey, undefined],
  ["whitespace-only keys", projectUrl, " \t ", " \t "],
  ["malformed URL", "https://[invalid-test-host", publishableKey, anonKey],
  ["non-HTTP(S) URL", "javascript:void(0)", undefined, anonKey],
  ["privileged primary key", projectUrl, "sb_secret_test_key", anonKey],
  ["privileged fallback key", projectUrl, undefined, "sb_secret_test_key"],
])(
  "reports unconfigured for %s and keeps configured values out of the error",
  async (_case, url, primaryKey, legacyKey) => {
    vi.stubEnv("VITE_SUPABASE_URL", url);
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", primaryKey);
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", legacyKey);
    const { getSupabaseClient, isSupabaseConfigured } =
      await import("@/lib/supabase");

    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseClient).toThrow(new Error(configurationError));
  },
);

it.each([
  ["publishable key only", publishableKey, undefined, publishableKey],
  ["both keys set", publishableKey, anonKey, publishableKey],
  ["publishable key absent", undefined, anonKey, anonKey],
  ["publishable key blank", " \t ", anonKey, anonKey],
])(
  "initializes one Auth client without a network request with %s",
  async (_case, primaryKey, legacyKey, expectedKey) => {
    vi.stubEnv("VITE_SUPABASE_URL", projectUrl);
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", primaryKey);
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", legacyKey);
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(
        Response.json({ message: "Invalid token" }, { status: 401 }),
      );
    vi.stubGlobal("fetch", fetch);
    const { getSupabaseClient, isSupabaseConfigured } =
      await import("@/lib/supabase");

    expect(isSupabaseConfigured()).toBe(true);
    const client = getSupabaseClient();

    try {
      expect(getSupabaseClient()).toBe(client);
      expect(Object.keys(client)).toEqual(["auth"]);
      await expect(client.auth.getSession()).resolves.toEqual({
        data: { session: null },
        error: null,
      });
      expect(fetch).not.toHaveBeenCalled();

      await client.auth.getUser("test-access-token");
      const headers = new Headers(fetch.mock.calls[0]?.[1]?.headers);
      expect(headers.get("apikey")).toBe(expectedKey);
    } finally {
      await client.auth.dispose();
    }
  },
);
