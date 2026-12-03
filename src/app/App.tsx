import { useEffect, useEffectEvent, useRef, useState } from "react";
import type {
  ResetProps,
  SignInProps,
  WorkspaceProps,
} from "@/app/types/app.types";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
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
import {
  CERTIFICATE_STEP_LABELS,
  CERTIFICATE_STEPS,
} from "@/features/certificates/state/certificate-reducer";
import type { CertificateStep } from "@/features/certificates/types/certificate-session.types";

const passwordSymbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";
const clearWorkLabel = "Clear work and start new session";
const keepOrganizer = "Your current organizer sign-in will be kept.";
const remoteSignOutError = "Remote sign-out could not be confirmed.";
const reauthCopy = {
  title: "Sign in again",
  description: "Sign in again to continue. Your work is retained in this tab.",
  notice:
    "Open any password recovery link in another tab, then return here to sign in.",
};

function writeStep(step: CertificateStep, replace = true) {
  const url = new URL(location.href);
  url.searchParams.set("step", step);
  if (url.href === location.href) return;
  if (replace) history.replaceState(history.state, "", url);
  else history.pushState(history.state, "", url);
}

function Workspace(props: WorkspaceProps) {
  const {
    organizerEmail,
    activeStep,
    redirectNotice,
    onSelectStep,
    onSignOut,
  } = props;
  return (
    <section className="grid gap-4 rounded-surface border border-divider bg-surface p-6 wrap-anywhere">
      <h1 className="text-page">Hugo Certificate Generator</h1>
      <p className="text-muted">{organizerEmail}</p>
      <Button variant="secondary" onClick={onSignOut}>
        Sign out
      </Button>
      <nav aria-label="Certificate steps" className="grid gap-2">
        {CERTIFICATE_STEPS.map((step) => (
          <Button
            key={step}
            variant={activeStep === step ? "primary" : "secondary"}
            aria-current={activeStep === step ? "step" : undefined}
            onClick={() => onSelectStep(step)}
          >
            {CERTIFICATE_STEP_LABELS[step]}
          </Button>
        ))}
      </nav>
      {redirectNotice && (
        <InlineAlert severity="info">{redirectNotice}</InlineAlert>
      )}
    </section>
  );
}

function SignInScreen(props: SignInProps) {
  const { setEmail, setPassword, setShowPassword, submit, ...fields } =
    useSignIn();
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
  const { state, resetSession, resolveStep, setStep } = useCertificateSession();
  const { activeStep, hasWork, ownerUserId } = state;
  const [recovering, setRecovering] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [signOutWarning, setSignOutWarning] = useState("");
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null);
  const [confirmFor, setConfirmFor] = useState<string>();
  const canEnter = !auth.linkProblem && !auth.passwordSetup && !busy;
  const organizer =
    canEnter && auth.status === "authenticated" ? auth.user : null;
  const organizerId = organizer?.id ?? null;
  const [prevOrganizerId, setPrevOrganizerId] = useState(organizerId);
  if (organizerId !== prevOrganizerId) {
    setPrevOrganizerId(organizerId);
    setConfirmFor(undefined);
    if (organizerId !== null) {
      setSignOutWarning("");
      setPasswordUpdated(false);
      setRecovering(false);
    }
  }
  const mismatch =
    organizer !== null && ownerUserId !== null && ownerUserId !== organizer.id;
  const workspaceActive = organizer !== null && !mismatch;

  function selectStep(requested: CertificateStep, replace = false) {
    const { step, reason } = resolveStep(requested);
    setStep(step);
    setRedirectNotice(reason);
    writeStep(step, replace || step === activeStep);
  }

  const syncFromLocation = useEffectEvent((opening: boolean) => {
    if (!workspaceActive) return;
    if (opening && hasWork) {
      writeStep(activeStep);
      return;
    }
    const requested = new URLSearchParams(location.search).get("step");
    selectStep(
      CERTIFICATE_STEPS.find((step) => step === requested) ?? "setup",
      true,
    );
  });

  useEffect(() => {
    if (!workspaceActive) return;
    let active = true;
    queueMicrotask(() => {
      if (active) syncFromLocation(true);
    });
    const onPopState = () => syncFromLocation(false);
    window.addEventListener("popstate", onPopState);
    return () => {
      active = false;
      window.removeEventListener("popstate", onPopState);
    };
  }, [workspaceActive]);

  useEffect(() => {
    if (!hasWork) return;
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [hasWork]);

  function clearSession() {
    resetSession();
    setConfirmFor(undefined);
    writeStep("setup");
    setRedirectNotice(null);
  }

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
          setPasswordUpdated(true);
          setSignOutWarning(
            result.remoteSignOutConfirmed ? "" : remoteSignOutError,
          );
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
      if (clearWork) clearSession();
      const result = await auth.signOut();
      const warning = clearWork
        ? `Local work cleared. ${remoteSignOutError}`
        : hasWork
          ? `${remoteSignOutError} Retained work is still in this tab.`
          : remoteSignOutError;
      setSignOutWarning((previous) =>
        result.remoteConfirmed ? "" : previous || warning,
      );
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
  if (organizer) {
    const confirmLabel = mismatch ? clearWorkLabel : "Sign out";
    const confirmation = `${mismatch ? "clear" : "sign-out"}:${organizer.id}`;
    return (
      <>
        {mismatch ? (
          <AuthCard
            title="Identity mismatch"
            description="The certificate work in this tab belongs to another organizer."
          >
            <Button onClick={() => void signOut()}>
              Sign in as original organizer
            </Button>
            <Button
              variant="secondary"
              onClick={() => setConfirmFor(confirmation)}
            >
              {clearWorkLabel}
            </Button>
          </AuthCard>
        ) : (
          <Workspace
            organizerEmail={organizer.email}
            activeStep={activeStep}
            redirectNotice={redirectNotice}
            onSelectStep={selectStep}
            onSignOut={() =>
              hasWork ? setConfirmFor(confirmation) : void signOut(true)
            }
          />
        )}
        <ConfirmDialog
          open={confirmFor === confirmation}
          title={mismatch ? "Clear retained work?" : "Sign out?"}
          confirmLabel={confirmLabel}
          lossSummary="The retained open-tab certificate work will be cleared."
          retainedSummary={mismatch ? keepOrganizer : undefined}
          onCancel={() => setConfirmFor(undefined)}
          onConfirm={() => {
            if (mismatch) clearSession();
            else void signOut(true);
          }}
        />
      </>
    );
  }
  if (recovering)
    return <RecoveryScreen onBackToSignIn={() => setRecovering(false)} />;

  const reauthenticating = auth.status === "expired" || hasWork;
  const notice = passwordUpdated
    ? "Password updated. Sign in with your new password."
    : undefined;
  return (
    <>
      {signOutWarning && (
        <InlineAlert
          severity="warning"
          role="alert"
          action={
            <Button variant="secondary" onClick={() => void signOut()}>
              Retry remote sign-out
            </Button>
          }
        >
          {signOutWarning}
        </InlineAlert>
      )}
      <SignInScreen
        {...(reauthenticating ? reauthCopy : { notice })}
        onForgotPassword={() => setRecovering(true)}
      />
    </>
  );
}

export default function App() {
  return (
    <main className="grid min-h-dvh content-center px-4 py-8 sm:px-6">
      <div className="mx-auto grid w-full min-w-0 max-w-md gap-4 lg:max-w-5xl">
        <AppScreen />
      </div>
    </main>
  );
}
