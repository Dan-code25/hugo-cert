import { Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { TextField } from "@/components/ui/TextField";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { PasswordVisibilityButton } from "@/features/auth/components/PasswordVisibilityButton";
import type { ResetPasswordFormProps } from "@/features/auth/types/auth-views.types";

const errors = {
  weak_password: "Choose a password that meets the requirements below.",
  same_password: "Choose a different password from your current one.",
  session_expired: "Your session expired. Get a new link before trying again.",
  failed: "Could not save your password. Try again.",
};

export function ResetPasswordForm(props: ResetPasswordFormProps) {
  const { showPassword, submitError, status } = props;
  const title = props.mode === "invite" ? "Set password" : "Reset password";
  const busy = status !== "idle";
  const type = showPassword ? "text" : "password";
  const error = submitError && errors[submitError];
  return (
    <AuthCard
      title={title}
      description="Choose and confirm a new password."
      onSubmit={props.onSubmit}
      busy={busy}
    >
      {status === "validating" && (
        <InlineAlert severity="info">Checking your link…</InlineAlert>
      )}
      {error && <InlineAlert severity="error">{error}</InlineAlert>}
      <TextField
        label="New password"
        name="password"
        type={type}
        autoComplete="new-password"
        startIcon={<Lock aria-hidden="true" className="size-5" />}
        required
        disabled={busy}
        value={props.password}
        onChange={(event) => props.onPasswordChange(event.currentTarget.value)}
        error={props.fieldErrors?.password}
        helpText="Use at least 8 characters, including lowercase letters, uppercase letters, digits, and symbols."
        endAdornment={
          <PasswordVisibilityButton
            label="Show passwords"
            showPassword={showPassword}
            onTogglePassword={props.onTogglePassword}
            disabled={busy}
          />
        }
      />
      <TextField
        label="Confirm password"
        name="confirm-password"
        type={type}
        autoComplete="new-password"
        startIcon={<Lock aria-hidden="true" className="size-5" />}
        required
        disabled={busy}
        value={props.confirmPassword}
        onChange={(event) =>
          props.onConfirmPasswordChange(event.currentTarget.value)
        }
        error={props.fieldErrors?.confirmPassword}
      />
      <Button type="submit" busy={busy}>
        {title}
      </Button>
      <Button variant="secondary" onClick={props.onBackToSignIn}>
        Back to sign in
      </Button>
    </AuthCard>
  );
}
