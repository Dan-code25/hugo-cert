import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { ResetProps, SignInProps } from "@/app/types/app.types";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { LinkProblemView } from "@/features/auth/components/LinkProblemView";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useForgotPassword } from "@/features/auth/hooks/use-forgot-password";
import { useResetPassword } from "@/features/auth/hooks/use-reset-password";
import { useSignIn } from "@/features/auth/hooks/use-sign-in";
import type { ForgotPasswordFormProps } from "@/features/auth/types/auth-views.types";
import { CertificateWorkspace } from "@/features/certificates/CertificateWorkspace";
import { useCertificateSession } from "@/features/certificates/hooks/use-certificate-session";
import { useStepHistory } from "@/features/certificates/hooks/use-step-history";

const clearWorkLabel = "Clear work and start new session";
const keepOrganizer = "Your current organizer sign-in will be kept.";
const remoteSignOutError = "Remote sign-out could not be confirmed.";
const reauthCopy = {
  title: "Sign in again",
  description: "Sign in again to continue. Your work is retained in this tab.",
  notice:
    "Open any password recovery link in another tab, then return here to sign in.",
};

function authPage(content: ReactNode) {
  return (
    <main className="grid min-h-dvh content-center px-4 py-8 sm:px-6">
      <div className="mx-auto grid w-full min-w-0 max-w-md gap-4 lg:max-w-5xl">
        {content}
      </div>
    </main>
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
  const fields = useForgotPassword();
  return <ForgotPasswordForm {...props} {...fields} />;
}

function ResetScreen({ onSave, ...props }: ResetProps) {
  const fields = useResetPassword(onSave);
  return <ResetPasswordForm {...props} {...fields} />;
}

export default function App() {
  const auth = useAuth();
  const { state, resetSession } = useCertificateSession();
  const { activeStep, hasWork, ownerUserId, stepReadiness } = state;
  const [recovering, setRecovering] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [signOutWarning, setSignOutWarning] = useState("");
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

  const { redirectNotice, selectStep, resetStepHistory } =
    useStepHistory(workspaceActive);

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
    resetStepHistory();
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
    return authPage(
      <AuthCard title="Checking access" description="Preparing sign-in.">
        <p role="status">Please wait…</p>
      </AuthCard>,
    );
  if (auth.status === "unconfigured")
    return authPage(
      <AuthCard title="Sign-in unavailable" description="Ask a maintainer.">
        <InlineAlert severity="error">
          Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart.
        </InlineAlert>
      </AuthCard>,
    );
  if (auth.linkProblem)
    return authPage(
      <LinkProblemView
        {...auth.linkProblem}
        onRequestRecovery={() => leaveLinkProblem(true)}
        onBackToSignIn={() => leaveLinkProblem(false)}
      />,
    );
  if (auth.passwordSetup)
    return authPage(
      <ResetScreen
        key={auth.passwordSetup}
        mode={auth.passwordSetup}
        status={busy ? "submitting" : "idle"}
        onSave={updatePassword}
        onBackToSignIn={() => void signOut()}
      />,
    );
  if (organizer) {
    const confirmLabel = mismatch ? clearWorkLabel : "Sign out";
    const confirmation = `${mismatch ? "clear" : "sign-out"}:${organizer.id}`;
    return (
      <>
        {mismatch ? (
          authPage(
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
            </AuthCard>,
          )
        ) : (
          <CertificateWorkspace
            organizerEmail={organizer.email}
            activeStep={activeStep}
            stepReadiness={stepReadiness}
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
    return authPage(
      <RecoveryScreen onBackToSignIn={() => setRecovering(false)} />,
    );

  const reauthenticating = auth.status === "expired" || hasWork;
  const notice = passwordUpdated
    ? "Password updated. Sign in with your new password."
    : undefined;
  return authPage(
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
    </>,
  );
}
