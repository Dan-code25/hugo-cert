import { act, fireEvent, render, screen } from "@testing-library/react";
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
const auth = {
  initialize: async () => ({ error: null }),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void,
  ) {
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
});
afterEach(() => window.history.replaceState(null, "", "/"));

const { findByRole, getByRole, getByLabelText, queryByRole } = screen;
const button = (name: string) => getByRole("button", { name });
const click = (name: string) => userEvent.click(button(name));
const heading = (name: string) => getByRole("heading", { name });
const findHeading = (name: string) => findByRole("heading", { name });
const enter = (label: string, value: string) =>
  fireEvent.change(getByLabelText(label), { target: { value } });
function TestApp() {
  const { state, recordWork } = useCertificateSession();
  return (
    <>
      <App />
      <button onClick={() => recordWork(organizer.id)}>
        {state.hasWork ? "Work retained" : "Record work"}
      </button>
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
    redirectTo: window.location.origin,
  });
  expect(getByRole("status")).toHaveTextContent(
    /if an approved account exists/i,
  );
  await click("Back to sign in");
  expect(heading("Sign in")).toBeVisible();
});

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
    expect(heading("Hugo Certificate Generator")).toBeVisible();
    await click("Record work");
    expect(button("Work retained")).toBeVisible();
    auth.signOut.mockClear();
    await click("Sign out");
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

it("clears a failed recovery callback and opens a fresh recovery request", async () => {
  initialSession = session;
  history.replaceState(null, "", "/?error_code=otp_expired");
  renderApp();
  await findHeading("Link problem");
  await click("Request a new recovery email");
  expect(heading("Forgot password")).toBeVisible();
});
