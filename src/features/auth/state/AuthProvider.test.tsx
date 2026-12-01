import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useSignIn } from "@/features/auth/hooks/use-sign-in";
import { AuthProvider } from "@/features/auth/state/AuthProvider";

const user = { id: "organizer", email: "organizer@example.test" };
const session = { user, access_token: "test-token" } as Session;
const auth = {
  initialize: async () => ({ error: null }),
  getUser: vi.fn(),
  signOut: vi.fn(),
  signInWithPassword: vi.fn(),
  admin: { signOut: vi.fn() },
  onAuthStateChange(
    callback: (event: AuthChangeEvent, value: Session) => void,
  ) {
    queueMicrotask(() => callback("INITIAL_SESSION", session));
    return { data: { subscription: { unsubscribe() {} } } };
  },
};
vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: () => true,
  getSupabaseClient: () => ({ auth }),
}));
afterEach(() => window.history.replaceState(null, "", "/"));

const renderAuth = () =>
  act(async () => renderHook(useAuth, { wrapper: AuthProvider }));

it.each([
  [null, "valid", "authenticated"],
  [{ status: 401 }, "expired_or_denied", "expired"],
  [{ status: 403 }, "expired_or_denied", "expired"],
  [{ code: "user_banned" }, "expired_or_denied", "expired"],
  [{ status: 503 }, "network_error", "authenticated"],
  [new TypeError("offline"), "network_error", "authenticated"],
])("verifies live access with %j", async (error, outcome, status) => {
  const { result } = await renderAuth();
  expect(result.current.status).toBe("authenticated");
  const data = { user: error ? null : user };
  if (error instanceof Error) auth.getUser.mockRejectedValueOnce(error);
  else auth.getUser.mockResolvedValueOnce({ data, error });
  const verified = await act(result.current.verifyLiveSession);
  expect(verified.status).toBe(outcome);
  if (verified.status === "valid") expect(verified.user).toEqual(user);
  expect(result.current.status).toBe(status);
});

it.each([
  ["&type=invite&access_token=test#step=names", "invite", null],
  ["#type=recovery&refresh_token=test&step=names", "recovery", null],
  ["&error=access_denied&error_code=otp_expired#step=names", null, "recovery"],
])(
  "handles callback %s and preserves the workspace URL",
  async (params, setup, problem) => {
    history.replaceState(
      { step: "layout" },
      "",
      `/callback?step=layout${params}`,
    );
    const { result } = await renderAuth();
    expect(result.current.passwordSetup).toBe(setup);
    expect(result.current.linkProblem?.flow ?? null).toBe(problem);
    expect(location.href).toBe(
      location.origin + "/callback?step=layout#step=names",
    );
    expect(history.state).toEqual({ step: "layout" });
  },
);

it("clears local auth on remote failure and can retry revocation", async () => {
  const { result } = await renderAuth();
  auth.signOut.mockRejectedValueOnce(new Error("offline"));
  auth.admin.signOut.mockResolvedValueOnce({ error: null });
  expect((await act(result.current.signOut)).remoteConfirmed).toBe(false);
  expect(auth.signOut.mock.calls).toEqual([[], [{ scope: "local" }]]);
  expect(result.current.status).toBe("unauthenticated");
  expect(result.current.user).toBeNull();
  expect((await act(result.current.signOut)).remoteConfirmed).toBe(true);
  expect(auth.admin.signOut).toHaveBeenCalledWith(session.access_token);
});

it("submits once while pending and preserves email on failure", async () => {
  const { result } = renderHook(useSignIn, { wrapper: AuthProvider });
  auth.signInWithPassword.mockRejectedValueOnce(new Error("offline"));
  act(() => {
    result.current.setEmail(` ${user.email} `);
    result.current.setPassword(" password ");
  });
  await act(async () => {
    await Promise.all([result.current.submit(), result.current.submit()]);
  });
  expect(auth.signInWithPassword.mock.calls).toEqual([
    [{ email: user.email, password: " password " }],
  ]);
  expect(result.current.email).toBe(` ${user.email} `);
  expect(result.current.submitError).toBeTruthy();
});
