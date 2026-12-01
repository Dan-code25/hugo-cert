import { afterEach, expect, it, vi } from "vitest";

import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const projectUrl = "https://test-project.supabase.co";
const anonKey = "test-public-anon-key";
const configurationError =
  "Supabase Auth is not configured. Set VITE_SUPABASE_URL to a valid HTTP(S) URL and VITE_SUPABASE_ANON_KEY to a public key.";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("loads the module with no Supabase environment variables", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", undefined);
  vi.resetModules();

  await expect(import("@/lib/supabase")).resolves.toBeDefined();
});

it.each([
  { invalidField: "missing URL", url: undefined, key: anonKey },
  { invalidField: "missing key", url: projectUrl, key: undefined },
  { invalidField: "whitespace-only URL", url: " \t ", key: anonKey },
  { invalidField: "whitespace-only key", url: projectUrl, key: " \t " },
  { invalidField: "malformed URL", url: "https://", key: anonKey },
  { invalidField: "non-HTTP(S) URL", url: "javascript:void(0)", key: anonKey },
])(
  "reports a $invalidField as unconfigured and throws a safe error",
  ({ url, key }) => {
    vi.stubEnv("VITE_SUPABASE_URL", url);
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", key);

    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseClient).toThrow(new Error(configurationError));
  },
);

it("initializes and reuses one Auth client without a network request", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", projectUrl);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", anonKey);
  const fetch = vi.fn(() => {
    throw new Error("Unexpected network request");
  });
  vi.stubGlobal("fetch", fetch);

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
  } finally {
    await client.auth.dispose();
  }
});
