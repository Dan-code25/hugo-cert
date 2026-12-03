import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import App from "@/app/App";
import { AppProviders } from "@/app/AppProviders";
import { useCertificateSession } from "@/features/certificates/hooks/use-certificate-session";

const organizer = { id: "organizer", email: "organizer@example.test" };
const session = { user: organizer, access_token: "test-token" } as Session;
let initialSession: Session | null;
let configured: boolean;
let authChange: (event: AuthChangeEvent, session: Session | null) => void;
const revokeObjectURL = vi.fn();
const auth = {
  initialize: async () => ({ error: null }),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  admin: { signOut: vi.fn() },
  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void,
  ) {
    authChange = callback;
    queueMicrotask(() => callback("INITIAL_SESSION", initialSession));
    return { data: { subscription: { unsubscribe() {} } } };
  },
};
vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: () => configured,
  getSupabaseClient: () => ({ auth }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  initialSession = null;
  configured = true;
  auth.signOut.mockResolvedValue({ error: null });
  auth.admin.signOut.mockResolvedValue({ error: null });
  Object.assign(URL, { revokeObjectURL });
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  window.history.replaceState(null, "", "/");
});

const { findByRole, getByRole, getByLabelText, queryByRole } = screen;
const button = (name: string) => getByRole("button", { name });
const click = (name: string) => userEvent.click(button(name));
const heading = (name: string) => getByRole("heading", { name });
const findHeading = (name: string) => findByRole("heading", { name });
const enter = (label: string, value: string) =>
  fireEvent.change(getByLabelText(label), { target: { value } });
function TestApp() {
  const { state, recordWork, registerObjectUrl } = useCertificateSession();
  return (
    <>
      <App />
      <button
        onClick={() => {
          registerObjectUrl("blob:test-template");
          recordWork(organizer.id, { setup: true, names: true, layout: true });
        }}
      >
        {state.hasWork ? "Work retained" : "Record work"}
      </button>
      <span hidden data-testid="session">
        {JSON.stringify(state)}
      </span>
    </>
  );
}
const renderApp = () => render(<TestApp />, { wrapper: AppProviders });

it("explains how to configure authentication before an organizer can sign in", () => {
  configured = false;
  renderApp();
  expect(button("Record work")).toBeVisible();
  expect(getByRole("alert")).toHaveTextContent(
    /VITE_SUPABASE_URL.*VITE_SUPABASE_PUBLISHABLE_KEY/,
  );
  expect(queryByRole("button", { name: "Sign in" })).not.toBeInTheDocument();
});

it("validates a recovery email and shows a neutral result before returning to sign in", async () => {
  auth.resetPasswordForEmail.mockResolvedValue({
    error: { code: "user_not_found" },
  });
  renderApp();
  await findHeading("Sign in");
  await click("Forgot password?");
  enter("Email", "invalid");
  await click("Send recovery email");
  expect(getByLabelText("Email")).toBeInvalid();
  expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  enter("Email", organizer.email);
  await click("Send recovery email");
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(organizer.email, {
    redirectTo: `${window.location.origin}/`,
  });
  expect(getByRole("status")).toHaveTextContent(
    /if an approved account exists/i,
  );
  await click("Back to sign in");
  expect(heading("Sign in")).toBeVisible();
});

it.each([
  ["/", "/hugo-cert/?step=setup#frag"],
  ["/hugo-cert/", "/hugo-cert/nested/?step=setup#frag"],
])(
  "sends a clean subpath recovery redirect with base %s from %s",
  async (base, path) => {
    vi.stubEnv("BASE_URL", base);
    history.replaceState(null, "", path);
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    renderApp();
    await findHeading("Sign in");
    await click("Forgot password?");
    enter("Email", organizer.email);
    await click("Send recovery email");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledExactlyOnceWith(
      organizer.email,
      { redirectTo: `${window.location.origin}/hugo-cert/` },
    );
  },
);

it.each(["invite", "recovery"])(
  "completes %s setup and sign-out",
  async (mode) => {
    const title = mode === "invite" ? "Set password" : "Reset password";
    initialSession = session;
    const hash = `#type=${mode}&access_token=test-token`;
    history.replaceState(null, "", hash);
    auth.updateUser.mockResolvedValue({ error: null });
    if (mode === "recovery")
      auth.signOut.mockResolvedValueOnce({ error: { status: 503 } });
    renderApp();
    await findHeading(title);
    enter("New password", "Test1234");
    await click(title);
    expect(getByLabelText("New password")).toBeInvalid();
    enter("New password", "Test123!");
    enter("Confirm password", "Other123!");
    await click(title);
    expect(getByLabelText("Confirm password")).toBeInvalid();
    expect(auth.updateUser).not.toHaveBeenCalled();
    enter("Confirm password", "Test123!");
    await click(title);
    expect(auth.updateUser).toHaveBeenLastCalledWith({ password: "Test123!" });
    expect(await findHeading("Sign in")).toBeVisible();
    expect(screen.getByText(/password updated/i)).toBeVisible();
    expect(!!queryByRole("alert")).toBe(mode === "recovery");
    const data = { user: organizer, session };
    auth.signInWithPassword.mockResolvedValue({ data, error: null });
    enter("Email", organizer.email);
    enter("Password", "Test123!");
    await click("Sign in");
    expect(heading("Setup")).toBeVisible();
    await click("Record work");
    expect(button("Work retained")).toBeVisible();
    auth.signOut.mockClear();
    await click("Sign out");
    await confirm("Sign out");
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect(heading("Sign in")).toBeVisible();
    expect(screen.queryByText(/password updated/i)).not.toBeInTheDocument();
    expect(button("Record work")).toBeVisible();
  },
);

it("keeps a pending recovery update gated, shows failure, and safely exits", async () => {
  initialSession = session;
  history.replaceState(null, "", "/#type=recovery&access_token=test-token");
  auth.updateUser.mockResolvedValue({ error: { code: "same_password" } });
  renderApp();
  await findHeading("Reset password");
  enter("New password", "Test123!");
  enter("Confirm password", "Test123!");
  const form = getByRole("form", { name: "Reset password" });
  await act(async () => {
    fireEvent.submit(form);
    fireEvent.submit(form);
    fireEvent.click(button("Back to sign in"));
  });
  expect(auth.updateUser).toHaveBeenCalledOnce();
  expect(auth.signOut).not.toHaveBeenCalled();
  expect(getByRole("alert")).toHaveTextContent(/choose a different password/i);
  expect(heading("Reset password")).toBeVisible();
  expect(screen.queryByText(/password updated/i)).not.toBeInTheDocument();
  await click("Back to sign in");
  expect(auth.signOut).toHaveBeenCalledOnce();
  expect(heading("Sign in")).toBeVisible();
});

const confirm = (name: string) =>
  userEvent.click(within(getByRole("dialog")).getByRole("button", { name }));
const readSession = () => screen.getByTestId("session").textContent;
const otherSession = {
  ...session,
  user: { ...session.user, id: "other", email: "other@example.test" },
};
async function openWorkspace() {
  initialSession = session;
  renderApp();
  await findHeading("Setup");
}
async function signInWith(session: Session) {
  auth.signInWithPassword.mockResolvedValue({
    data: { session, user: session.user },
    error: null,
  });
  enter("Email", session.user.email!);
  enter("Password", "Test123!");
  await click("Sign in");
}

it("hides the workspace on expiry and resumes the exact session for the same organizer", async () => {
  await openWorkspace();
  await click("Record work");
  await click("Layout");
  const retained = readSession();
  await click("Sign out");
  expect(getByRole("dialog", { name: "Sign out?" })).toBeVisible();
  act(() => authChange("SIGNED_OUT", null));
  expect(heading("Sign in again")).toBeVisible();
  expect(screen.getByText(/recovery link in another tab/i)).toBeVisible();
  expect(queryByRole("button", { name: "Sign out" })).toBeNull();
  await click("Forgot password?");
  expect(heading("Forgot password")).toBeVisible();
  await click("Back to sign in");
  expect(heading("Sign in again")).toBeVisible();
  expect(readSession()).toBe(retained);
  await signInWith(session);
  expect(queryByRole("dialog")).toBeNull();
  expect(button("Layout")).toHaveAttribute("aria-current", "step");
  expect(readSession()).toBe(retained);
});

it("signs out immediately when the workspace is empty", async () => {
  await openWorkspace();
  await click("Sign out");
  expect(auth.signOut).toHaveBeenCalledOnce();
  expect(queryByRole("dialog")).toBeNull();
  expect(heading("Sign in")).toBeVisible();
});

it("drops the abandoned recovery screen after a cross-tab sign-in", async () => {
  renderApp();
  await findHeading("Sign in");
  await click("Forgot password?");
  act(() => authChange("SIGNED_IN", session));
  expect(heading("Setup")).toBeVisible();
  act(() => authChange("SIGNED_OUT", null));
  expect(heading("Sign in again")).toBeVisible();
});

it("isolates retained work and lets the new organizer return or confirm clearing it", async () => {
  await openWorkspace();
  await click("Record work");
  await click("Names");
  const retained = readSession();
  act(() => authChange("SIGNED_OUT", null));
  await signInWith(otherSession);
  expect(heading("Identity mismatch")).toBeVisible();
  expect(screen.queryByText(organizer.email)).toBeNull();
  expect(queryByRole("button", { name: "Names" })).toBeNull();
  auth.signOut.mockResolvedValueOnce({ error: { status: 503 } });
  await click("Sign in as original organizer");
  expect(heading("Sign in again")).toBeVisible();
  expect(getByRole("alert")).toHaveTextContent(
    "Remote sign-out could not be confirmed. Retained work is still in this tab.",
  );
  await click("Retry remote sign-out");
  expect(queryByRole("alert")).toBeNull();
  expect(readSession()).toBe(retained);
  await signInWith(otherSession);
  await click("Clear work and start new session");
  expect(getByRole("dialog")).toHaveAccessibleDescription(
    /certificate work.*current organizer sign-in/i,
  );
  await confirm("Clear work and start new session");
  expect(screen.getByText(otherSession.user.email)).toBeVisible();
  expect(JSON.parse(readSession()!).ownerUserId).toBeNull();
  expect(button("Record work")).toBeVisible();
  expect(location.search).toBe("?step=setup");
});

it("clears work and the leave warning before retrying a failed remote sign-out", async () => {
  await openWorkspace();
  const leaving = () =>
    !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(leaving()).toBe(false);
  await click("Record work");
  expect(leaving()).toBe(true);
  await click("Names");
  auth.signOut.mockResolvedValueOnce({ error: { status: 503 } });
  await click("Sign out");
  expect(auth.signOut).not.toHaveBeenCalled();
  expect(button("Work retained")).toBeInTheDocument();
  await confirm("Sign out");
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:test-template");
  expect(revokeObjectURL.mock.invocationCallOrder[0]).toBeLessThan(
    auth.signOut.mock.invocationCallOrder[0],
  );
  expect(button("Record work")).toBeVisible();
  expect(leaving()).toBe(false);
  expect(location.search).toBe("?step=setup");
  expect(getByRole("alert")).toHaveTextContent(
    "Local work cleared. Remote sign-out could not be confirmed.",
  );
  await click("Retry remote sign-out");
  expect(auth.admin.signOut).toHaveBeenCalledWith("test-token");
  expect(queryByRole("alert")).toBeNull();
  expect(button("Record work")).toBeVisible();
});

it("normalizes an inaccessible deep link and preserves work through Back and Forward", async () => {
  history.replaceState(null, "", "?step=layout");
  await openWorkspace();
  expect(await findByRole("status")).toHaveTextContent(
    "Complete Setup before opening Layout.",
  );
  expect(location.search).toBe("?step=setup");
  await click("Record work");
  await click("Names");
  const names = readSession();
  await click("Preview & Download");
  const preview = readSession();
  for (const [direction, name, expected, query] of [
    ["back", "Names", names, "?step=names"],
    ["forward", "Preview & Download", preview, "?step=preview"],
  ] as const) {
    history[direction]();
    await findByRole("button", { name, current: "step" });
    expect(readSession()).toBe(expected);
    expect(location.search).toBe(query);
  }
});

it("clears a failed recovery callback and opens a fresh recovery request", async () => {
  initialSession = session;
  history.replaceState(null, "", "/?error_code=otp_expired");
  renderApp();
  await findHeading("Link problem");
  await click("Request a new recovery email");
  expect(heading("Forgot password")).toBeVisible();
});
