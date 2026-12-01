import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  AuthRetryableFetchError,
  AuthSessionMissingError,
} from "@supabase/supabase-js";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useSignIn } from "@/features/auth/hooks/use-sign-in";
import { AuthProvider } from "@/features/auth/state/AuthProvider";

const user = { id: "organizer", email: "organizer@example.test" };
const session = { user, access_token: "test-token" } as Session;
const callbackUrl = "/callback?step=layout";
const configured = vi.fn();
let emit: ((event: AuthChangeEvent, value: Session | null) => void) | undefined;
const auth = {
  initialize: vi.fn(),
  getUser: vi.fn(),
  signOut: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  admin: { signOut: vi.fn() },
  onAuthStateChange(callback: NonNullable<typeof emit>) {
    emit = callback;
    queueMicrotask(() => callback("INITIAL_SESSION", session));
    return { data: { subscription: { unsubscribe() {} } } };
  },
};
vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: () => configured(),
  getSupabaseClient: () => ({ auth }),
}));
beforeEach(() => {
  vi.resetAllMocks();
  emit = undefined;
  configured.mockReturnValue(true);
  auth.initialize.mockResolvedValue({ error: null });
});
afterEach(() => window.history.replaceState(null, "", "/"));

const renderAuth = () =>
  act(async () => renderHook(useAuth, { wrapper: AuthProvider }));

it("keeps auth unconfigured when sign-out is requested", async () => {
  configured.mockReturnValue(false);
  const { result } = await renderAuth();
  expect(result.current.status).toBe("unconfigured");
  await act(result.current.signOut);
  expect(result.current.status).toBe("unconfigured");
  expect(auth.signOut).not.toHaveBeenCalled();
});

it.each([
  [null, "valid", "authenticated"],
  [{ status: 401 }, "expired_or_denied", "expired"],
  [{ status: 403 }, "expired_or_denied", "expired"],
  [{ code: "user_banned" }, "expired_or_denied", "expired"],
  [new AuthSessionMissingError(), "expired_or_denied", "expired"],
  [new AuthRetryableFetchError("offline", 0), "network_error", "authenticated"],
  [{ status: 503 }, "network_error", "authenticated"],
  [new TypeError("offline"), "network_error", "authenticated"],
])("verifies live access with %j", async (error, outcome, status) => {
  const { result } = await renderAuth();
  const data = { user: error ? null : user };
  if (error instanceof TypeError) auth.getUser.mockRejectedValueOnce(error);
  else auth.getUser.mockResolvedValueOnce({ data, error });
  const verified = await act(result.current.verifyLiveSession);
  expect(verified.status).toBe(outcome);
  if (verified.status === "valid") expect(verified.user).toEqual(user);
  expect(result.current.status).toBe(status);
});

it.each([
  ["&type=invite&access_token=test-token#step=names", "invite", null],
  ["#type=recovery&access_token=test-token&step=names", "recovery", null],
  ["&error=access_denied&error_code=otp_expired#step=names", null, "recovery"],
  ["&code=unhandled#step=names", null, "recovery"],
  ["&type=invite#step=names", null, null],
])("cleans callback %s", async (params, setup, problem) => {
  history.replaceState(null, "", callbackUrl + params);
  const { result } = await renderAuth();
  expect(result.current.passwordSetup).toBe(setup);
  expect(result.current.linkProblem?.flow ?? null).toBe(problem);
  expect(location.href).toBe(location.origin + callbackUrl + "#step=names");
});

it.each([false, true])("settles callback, rejected %s", async (reject) => {
  const url = "/callback?type=recovery&access_token=test-token&step=layout";
  history.replaceState(null, "", url);
  let finish!: () => void;
  auth.initialize.mockReturnValueOnce(
    new Promise((resolve, fail) => {
      const error = new Error("offline");
      finish = () => (reject ? fail(error) : resolve({ error }));
    }),
  );
  const { result } = await renderAuth();
  act(() => emit?.("PASSWORD_RECOVERY", session));
  expect(result.current.passwordSetup).toBeNull();
  expect(location.pathname + location.search).toBe(url);
  await act(async () => finish());
  expect(result.current.linkProblem?.flow).toBe("recovery");
  expect(result.current.passwordSetup).toBeNull();
  expect(location.search).toBe("?step=layout");
});

it.each([
  null,
  { status: 401 },
  { status: 403 },
  { status: 404 },
  new AuthSessionMissingError(),
])("reauthenticates and confirms sign-out retry with %j", async (error) => {
  const { result } = await renderAuth();
  act(() => emit?.("SIGNED_OUT", null));
  expect(result.current.status).toBe("expired");
  const fresh = { user, access_token: "fresh-token" };
  auth.signInWithPassword.mockResolvedValueOnce({
    data: { user, session: fresh },
    error: null,
  });
  await act(() => result.current.signIn(user.email, "password"));
  expect(result.current.status).toBe("authenticated");
  auth.signOut.mockRejectedValueOnce(new Error("offline"));
  auth.admin.signOut.mockResolvedValueOnce({ error });
  expect((await act(result.current.signOut)).remoteConfirmed).toBe(false);
  expect(auth.signOut.mock.calls).toEqual([[], [{ scope: "local" }]]);
  expect(result.current.status).toBe("unauthenticated");
  expect(result.current.user).toBeNull();
  expect((await act(result.current.signOut)).remoteConfirmed).toBe(true);
  expect(auth.admin.signOut).toHaveBeenCalledWith(fresh.access_token);
  auth.signOut.mockResolvedValueOnce({ error: null });
  expect((await act(result.current.signOut)).remoteConfirmed).toBe(true);
  expect(auth.admin.signOut).toHaveBeenCalledOnce();
});

it("keeps recovery broadcasts from changing a working tab", async () => {
  const { result } = await renderAuth();
  const current = result.current;
  act(() => emit?.("PASSWORD_RECOVERY", session));
  expect(result.current.passwordSetup).toBeNull();
  act(() => emit?.("TOKEN_REFRESHED", session));
  expect(result.current).toBe(current);
  act(() => emit?.("SIGNED_OUT", null));
  act(() => emit?.("PASSWORD_RECOVERY", session));
  expect(result.current.status).toBe("expired");
  expect(result.current.passwordSetup).toBeNull();
});

it.each([
  [{ code: "user_not_found" }, "sent"],
  [{ status: 429 }, "rate_limited"],
  [{ status: 503 }, "failed"],
])("reports recovery request %j as %s", async (error, status) => {
  const { result } = await renderAuth();
  auth.resetPasswordForEmail.mockResolvedValueOnce({ error });
  const { requestPasswordRecovery: request } = result.current;
  expect(await act(() => request(user.email, "/callback"))).toEqual({ status });
});

const failures = [
  "weak_password",
  "same_password",
  "session_expired",
  "failed",
];
it.each(failures)("reports password update failure %s", async (reason) => {
  history.replaceState(null, "", "/?type=invite&access_token=test-token");
  const { result } = await renderAuth();
  const code = reason === "failed" ? "unexpected" : reason;
  auth.updateUser.mockResolvedValueOnce({ error: { code } });
  const updated = await act(() => result.current.updatePassword("password"));
  expect(updated).toEqual({ status: "failed", reason });
  expect(result.current.passwordSetup).toBe("invite");
  expect(auth.signOut).not.toHaveBeenCalled();
});

it.each([true, false])("reports post-update sign-out %s", async (confirmed) => {
  history.replaceState(null, "", "/?type=invite&access_token=test-token");
  const { result } = await renderAuth();
  auth.updateUser.mockResolvedValueOnce({ error: null });
  auth.signOut.mockResolvedValue({
    error: confirmed ? null : new Error("offline"),
  });
  const updated = await act(() => result.current.updatePassword("password"));
  expect(auth.updateUser).toHaveBeenCalledWith({ password: "password" });
  expect(updated.status).toBe("updated");
  expect(updated).toHaveProperty("remoteSignOutConfirmed", confirmed);
  expect(result.current.status).toBe("unauthenticated");
  expect(result.current.passwordSetup).toBeNull();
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
