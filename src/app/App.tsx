import { useState } from "react";
import type {
  ResetScreenProps,
  SignInScreenProps,
} from "@/app/types/app.types";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { LinkProblemView } from "@/features/auth/components/LinkProblemView";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useSignIn } from "@/features/auth/hooks/use-sign-in";
import type {
  ForgotPasswordFormProps,
  ResetPasswordFormProps,
} from "@/features/auth/types/auth-views.types";

const passwordSymbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

function SignInScreen({ onSignedIn, ...props }: SignInScreenProps) {
  const { setEmail, setPassword, setShowPassword, submit, ...fields } =
    useSignIn(onSignedIn);
  return (
    <SignInForm
      {...props}
      {...fields}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTogglePassword={() => setShowPassword((visible) => !visible)}
      onSubmit={submit}
    />
  );
}

function RecoveryScreen(
  props: Pick<ForgotPasswordFormProps, "onBackToSignIn">,
) {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    ForgotPasswordFormProps["status"] | "invalid"
  >("idle");

  async function submit() {
    const address = email.trim();
    if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(address)) {
      setStatus("invalid");
      return;
    }
    setStatus("submitting");
    const redirectTo = window.location.origin;
    const result = await auth.requestPasswordRecovery(address, redirectTo);
    setStatus(result.status);
  }

  return (
    <ForgotPasswordForm
      {...props}
      email={email}
      emailError={
        status === "invalid" ? "Enter a valid email address." : undefined
      }
      status={status === "invalid" ? "idle" : status}
      onEmailChange={setEmail}
      onSubmit={submit}
    />
  );
}

function ResetScreen({ onUpdatePassword, ...props }: ResetScreenProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] =
    useState<ResetPasswordFormProps["fieldErrors"]>();
  const [submitError, setSubmitError] =
    useState<ResetPasswordFormProps["submitError"]>();

  async function submit() {
    const characters = [...password];
    const strong =
      characters.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /[0-9]/.test(password) &&
      characters.some((character) => passwordSymbols.includes(character));
    const errors: ResetPasswordFormProps["fieldErrors"] = {};
    if (!strong) errors.password = "Use the password requirements below.";
    if (password !== confirmPassword)
      errors.confirmPassword = "Enter the same password again.";
    setFieldErrors(errors);
    setSubmitError(null);
    if (errors.password || errors.confirmPassword) return;
    const result = await onUpdatePassword(password);
    if (result.status === "failed") setSubmitError(result.reason);
  }

  return (
    <ResetPasswordForm
      {...props}
      password={password}
      confirmPassword={confirmPassword}
      showPassword={showPassword}
      fieldErrors={fieldErrors}
      submitError={submitError}
      onPasswordChange={setPassword}
      onConfirmPasswordChange={setConfirmPassword}
      onTogglePassword={() => setShowPassword((visible) => !visible)}
      onSubmit={submit}
    />
  );
}

function AppScreen() {
  const auth = useAuth();
  const [recovering, setRecovering] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [remoteSignOutConfirmed, setRemoteSignOutConfirmed] =
    useState<boolean>();

  async function updatePassword(password: string) {
    setUpdatingPassword(true);
    const result = await auth.updatePassword(password);
    if (result.status === "updated") {
      setRemoteSignOutConfirmed(result.remoteSignOutConfirmed);
      setRecovering(false);
    }
    setUpdatingPassword(false);
    return result;
  }

  function leaveLinkProblem(retry: boolean) {
    auth.clearLinkProblem();
    setRecovering(retry);
    if (auth.user) void auth.signOut();
  }

  if (
    auth.status === "initializing" ||
    (updatingPassword && !auth.passwordSetup)
  )
    return (
      <AuthCard title="Checking access" description="Preparing sign-in.">
        <p role="status">Please wait…</p>
      </AuthCard>
    );
  if (auth.status === "unconfigured")
    return (
      <AuthCard
        title="Sign-in unavailable"
        description="Contact your maintainer."
      >
        <InlineAlert severity="error">
          Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart.
        </InlineAlert>
      </AuthCard>
    );
  if (auth.linkProblem)
    return (
      <LinkProblemView
        {...auth.linkProblem}
        onRequestRecovery={() => leaveLinkProblem(true)}
        onBackToSignIn={() => leaveLinkProblem(false)}
      />
    );
  if (auth.passwordSetup)
    return (
      <ResetScreen
        key={auth.passwordSetup}
        mode={auth.passwordSetup}
        status={updatingPassword ? "submitting" : "idle"}
        onUpdatePassword={updatePassword}
        onBackToSignIn={() => void auth.signOut()}
      />
    );
  if (auth.status === "authenticated" && auth.user)
    return (
      <section className="grid gap-4 rounded-surface border border-divider bg-surface p-6 wrap-anywhere">
        <h1 className="text-page">Hugo Certificate Generator</h1>
        <p className="text-muted">{auth.user.email}</p>
        <Button variant="secondary" onClick={() => void auth.signOut()}>
          Sign out
        </Button>
      </section>
    );
  if (recovering)
    return <RecoveryScreen onBackToSignIn={() => setRecovering(false)} />;

  const notice =
    remoteSignOutConfirmed !== undefined
      ? "Password updated. Sign in with your new password."
      : undefined;
  return (
    <>
      {remoteSignOutConfirmed === false && (
        <InlineAlert severity="warning" role="alert">
          Remote sign-out could not be confirmed.
        </InlineAlert>
      )}
      <SignInScreen
        notice={notice}
        onSignedIn={() => setRemoteSignOutConfirmed(undefined)}
        onForgotPassword={() => setRecovering(true)}
      />
    </>
  );
}

export default function App() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 py-8 max-sm:px-4">
      <AppScreen />
    </main>
  );
}
