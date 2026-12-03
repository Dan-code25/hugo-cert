import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { LinkProblemView } from "@/features/auth/components/LinkProblemView";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { SignInForm } from "@/features/auth/components/SignInForm";

const noop = () => {};
const email = { email: "organizer@example.test", onEmailChange: noop };
const password = {
  password: "test-password",
  onPasswordChange: noop,
  showPassword: false,
  onTogglePassword: noop,
};
const back = { onBackToSignIn: noop };
const { getByRole, getByLabelText, queryByText } = screen;
const button = (name: string) => getByRole("button", { name });
const heading = (name: string) => getByRole("heading", { name, level: 1 });
const submit = (name: string) => fireEvent.submit(getByRole("form", { name }));

it("hands invalid sign-in input to the supplied validation callback", async () => {
  const onSubmit = vi.fn();
  const props = { ...email, ...password, onSubmit };
  render(<SignInForm {...props} email="not-an-email" password="" />);
  await userEvent.click(button("Sign in"));
  expect(onSubmit).toHaveBeenCalledOnce();
});

it("opens password recovery by keyboard without submitting sign-in", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  const onForgotPassword = vi.fn();
  render(
    <SignInForm
      {...email}
      {...password}
      onSubmit={onSubmit}
      onForgotPassword={onForgotPassword}
    />,
  );
  for (const control of [
    getByLabelText("Email"),
    getByLabelText("Password"),
    button("Show password"),
    button("Forgot password?"),
  ]) {
    await user.tab();
    expect(control).toHaveFocus();
  }
  await user.keyboard("{Enter}");
  expect(onForgotPassword).toHaveBeenCalledOnce();
  expect(onSubmit).not.toHaveBeenCalled();
  await user.tab();
  expect(button("Sign in")).toHaveFocus();
});

it("preserves sign-in input on failure and guards busy submit", async () => {
  const onSubmit = vi.fn();
  const onTogglePassword = vi.fn();
  const onForgotPassword = vi.fn();
  const props = {
    ...email,
    ...password,
    onSubmit,
    onTogglePassword,
    onForgotPassword,
  };
  const { rerender } = render(<SignInForm {...props} />);
  const field = getByLabelText("Password");
  const toggle = button("Show password");
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(field).toHaveAttribute("type", "password");
  await userEvent.click(toggle);
  expect(onTogglePassword).toHaveBeenCalledOnce();
  expect(onSubmit).not.toHaveBeenCalled();

  const fieldErrors = { email: "Check email.", password: "Check password." };
  const submitError = "Could not sign in.";
  const errors = { fieldErrors, submitError };
  rerender(<SignInForm {...props} {...errors} showPassword submitting />);
  expect(field).toHaveAttribute("type", "text");
  expect(button("Show password")).toHaveAttribute("aria-pressed", "true");
  expect(button("Show password")).toBeDisabled();
  await userEvent.click(button("Show password"));
  expect(onTogglePassword).toHaveBeenCalledOnce();
  const recovery = button("Forgot password?");
  await userEvent.click(recovery);
  expect(onForgotPassword).not.toHaveBeenCalled();
  expect(recovery).toBeDisabled();
  expect(getByLabelText("Email")).toHaveValue(email.email);
  expect(getByLabelText("Email")).toHaveAccessibleDescription("Check email.");
  expect(field).toHaveAccessibleDescription("Check password.");
  expect(getByRole("alert")).toHaveTextContent(submitError);
  submit("Sign in");
  expect(onSubmit).not.toHaveBeenCalled();
  expect(queryByText(/sign ?up|register/i)).not.toBeInTheDocument();
});

it("announces neutral recovery confirmation and actionable errors", () => {
  const props = { ...email, ...back, onSubmit: noop };
  const { rerender } = render(<ForgotPasswordForm {...props} status="sent" />);
  expect(getByRole("status")).toHaveTextContent(
    /^If an approved account exists for this email, recovery instructions will be sent\.$/,
  );
  rerender(<ForgotPasswordForm {...props} status="rate_limited" />);
  expect(getByRole("alert")).toHaveTextContent(/try again later/i);
  rerender(<ForgotPasswordForm {...props} status="failed" />);
  expect(getByRole("alert")).toHaveTextContent(/could not send/i);
});

it("blocks Enter while a recovery request is pending", async () => {
  const onSubmit = vi.fn();
  const props = { ...email, ...back, onSubmit };
  render(<ForgotPasswordForm {...props} status="submitting" />);
  await userEvent.click(getByLabelText("Email"));
  await userEvent.keyboard("{Enter}");
  expect(onSubmit).not.toHaveBeenCalled();
});

it("shows password setup mode, rules, link validation and errors", async () => {
  const onSubmit = vi.fn();
  const onTogglePassword = vi.fn();
  const props = {
    ...password,
    ...back,
    confirmPassword: "",
    onConfirmPasswordChange: noop,
    onSubmit,
    onTogglePassword,
  };
  const { rerender } = render(
    <ResetPasswordForm {...props} mode="invite" status="validating" />,
  );
  expect(heading("Set password")).toBeVisible();
  expect(button("Set password")).toHaveAttribute("aria-busy", "true");
  expect(button("Show passwords")).toHaveAttribute("aria-pressed", "false");
  expect(button("Show passwords")).toBeDisabled();
  const newPassword = getByLabelText("New password");
  const confirmPassword = getByLabelText("Confirm password");
  expect(newPassword).toHaveAttribute("type", "password");
  expect(confirmPassword).toHaveAttribute("type", "password");
  expect(getByRole("status")).toHaveTextContent(/checking.*link/i);
  submit("Set password");
  expect(onSubmit).not.toHaveBeenCalled();

  const result = { submitError: "same_password", showPassword: true } as const;
  rerender(
    <ResetPasswordForm {...props} {...result} mode="recovery" status="idle" />,
  );
  expect(heading("Reset password")).toBeVisible();
  expect(button("Reset password")).toBeEnabled();
  const toggle = button("Show passwords");
  expect(toggle).toHaveAttribute("aria-pressed", "true");
  await userEvent.click(toggle);
  expect(onTogglePassword).toHaveBeenCalledOnce();
  expect(onSubmit).not.toHaveBeenCalled();
  expect(newPassword).toHaveAttribute("type", "text");
  expect(confirmPassword).toHaveAttribute("type", "text");
  expect(getByLabelText("New password")).toHaveAccessibleDescription(
    "Use at least 8 characters, including lowercase letters, uppercase letters, digits, and symbols.",
  );
  expect(getByRole("alert")).toHaveTextContent(/choose a different password/i);
});

it("offers context-specific link recovery and returns both flows to sign-in", async () => {
  const props = { onRequestRecovery: vi.fn(), onBackToSignIn: vi.fn() };
  const retry = "Request a new recovery email";
  const { rerender } = render(<LinkProblemView {...props} flow="recovery" />);
  const linkProblem = within(getByRole("region", { name: "Link problem" }));
  expect(linkProblem.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Link problem",
  );
  expect(screen.queryByRole("form")).not.toBeInTheDocument();
  await userEvent.click(linkProblem.getByRole("button", { name: retry }));
  await userEvent.click(button("Back to sign in"));
  expect(props.onRequestRecovery).toHaveBeenCalledOnce();

  rerender(<LinkProblemView {...props} flow="invite" />);
  expect(
    queryByText(/replacement invitation from the maintainer/i),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: retry })).not.toBeInTheDocument();
  expect(queryByText(/\S+@\S+/)).not.toBeInTheDocument();
  await userEvent.click(button("Back to sign in"));
  expect(props.onBackToSignIn).toHaveBeenCalledTimes(2);
});
