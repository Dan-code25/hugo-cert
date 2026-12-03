import { useRef, useState } from "react";
import type { ResetProps, SignInProps } from "@/app/types/app.types";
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
import { useCertificateSession } from "@/features/certificates/hooks/use-certificate-session";

const passwordSymbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

function SignInScreen({ onSignedIn, ...props }: SignInProps) {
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
  const { requestPasswordRecovery } = useAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    ForgotPasswordFormProps["status"] | "invalid"
  >("idle");
  const pending = useRef(false);

  async function submit() {
    if (pending.current) return;
    const address = email.trim();
    if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(address)) {
      setStatus("invalid");
      return;
    }
    pending.current = true;
    setStatus("submitting");
    try {
      const result = await requestPasswordRecovery(address, location.origin);
      setStatus(result.status);
    } catch {
      setStatus("failed");
    } finally {
      pending.current = false;
    }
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

function ResetScreen({ onSave, ...props }: ResetProps) {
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
    const result = await onSave(password);
    if (result?.status === "failed") setSubmitError(result.reason);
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
  const { resetSession } = useCertificateSession();
  const [recovering, setRecovering] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [remoteSignOutConfirmed, setRemoteSignOutConfirmed] =
    useState<boolean>();

  async function runAuthAction<T>(action: () => Promise<T>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      return await action();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function updatePassword(password: string) {
    return runAuthAction(async () => {
      try {
        const result = await auth.updatePassword(password);
        if (result.status === "updated") {
          setRemoteSignOutConfirmed(result.remoteSignOutConfirmed);
          setRecovering(false);
        }
        return result;
      } catch {
        return { status: "failed", reason: "failed" } as const;
      }
    });
  }

  function signOut(clearWork = false) {
    return runAuthAction(async () => {
      if (clearWork) resetSession();
      await auth.signOut();
    });
  }

  function leaveLinkProblem(retry: boolean) {
    auth.clearLinkProblem();
    setRecovering(retry);
    if (auth.user) void signOut();
  }

  if (auth.status === "initializing" || (busy && !auth.passwordSetup))
    return (
      <AuthCard title="Checking access" description="Preparing sign-in.">
        <p role="status">Please wait…</p>
      </AuthCard>
    );
  if (auth.status === "unconfigured")
    return (
      <AuthCard title="Sign-in unavailable" description="Ask a maintainer.">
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
        status={busy ? "submitting" : "idle"}
        onSave={updatePassword}
        onBackToSignIn={() => void signOut()}
      />
    );
  if (auth.status === "authenticated" && auth.user)
    return (
      <section className="grid gap-4 rounded-surface border border-divider bg-surface p-6 wrap-anywhere">
        <h1 className="text-page">Hugo Certificate Generator</h1>
        <p className="text-muted">{auth.user.email}</p>
        <Button variant="secondary" onClick={() => void signOut(true)}>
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
