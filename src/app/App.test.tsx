import { fireEvent, render, screen } from "@testing-library/react";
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
const heading = (name: string) => getByRole("heading", { name });
const findHeading = (name: string) => findByRole("heading", { name });
const change = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });
function SessionProbe() {
  return <p>Current step is {useCertificateSession().state.activeStep}</p>;
}
const renderApp = () =>
  render(
    <AppProviders>
      <App />
      <SessionProbe />
    </AppProviders>,
  );

it("explains how to configure authentication before an organizer can sign in", () => {
  configured = false;
  renderApp();
  expect(screen.getByText("Current step is setup")).toBeVisible();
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
  await userEvent.click(button("Forgot password?"));
  const email = getByLabelText("Email");
  change(email, "invalid");
  await userEvent.click(button("Send recovery email"));
  expect(email).toBeInvalid();
  expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();

  change(email, organizer.email);
  await userEvent.click(button("Send recovery email"));
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(organizer.email, {
    redirectTo: window.location.origin,
  });
  expect(getByRole("status")).toHaveTextContent(
    /if an approved account exists/i,
  );
  await userEvent.click(button("Back to sign in"));
  expect(heading("Sign in")).toBeVisible();
});

it.each([
  ["invite", "Set password"],
  ["recovery", "Reset password"],
])(
  "validates %s password setup and returns to sign in after success",
  async (mode, title) => {
    initialSession = session;
    const hash = `#type=${mode}&access_token=test-token`;
    history.replaceState(null, "", hash);
    auth.updateUser.mockResolvedValue({ error: null });
    if (mode === "recovery")
      auth.signOut.mockResolvedValueOnce({ error: { status: 503 } });
    renderApp();
    await findHeading(title);
    const password = getByLabelText("New password");
    const confirmation = getByLabelText("Confirm password");
    change(password, "Test1234");
    await userEvent.click(button(title));
    expect(password).toBeInvalid();
    change(password, "Test123!");
    change(confirmation, "Other123!");
    await userEvent.click(button(title));
    expect(confirmation).toBeInvalid();
    expect(auth.updateUser).not.toHaveBeenCalled();

    change(confirmation, "Test123!");
    await userEvent.click(button(title));
    expect(auth.updateUser).toHaveBeenLastCalledWith({ password: "Test123!" });
    expect(await findHeading("Sign in")).toBeVisible();
    expect(
      screen.getByText("Password updated. Sign in with your new password."),
    ).toBeVisible();
    const warning = screen.queryByRole("alert");
    expect(Boolean(warning)).toBe(mode === "recovery");
  },
);

it("clears a failed recovery callback and opens a fresh recovery request", async () => {
  initialSession = session;
  history.replaceState(null, "", "/?error_code=otp_expired");
  renderApp();
  await findHeading("Link problem");
  await userEvent.click(button("Request a new recovery email"));
  expect(heading("Forgot password")).toBeVisible();
  await userEvent.click(button("Back to sign in"));
  expect(heading("Sign in")).toBeVisible();
});
