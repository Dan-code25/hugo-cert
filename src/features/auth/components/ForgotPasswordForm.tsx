import { Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { TextField } from "@/components/ui/TextField";
import { AuthCard } from "@/features/auth/components/AuthCard";
import type { ForgotPasswordFormProps } from "@/features/auth/types/auth-views.types";

export function ForgotPasswordForm(props: ForgotPasswordFormProps) {
  const { status } = props;
  const submitting = status === "submitting";
  const error =
    status === "rate_limited"
      ? "Too many recovery requests. Try again later."
      : status === "failed" && "Could not send the recovery email. Try again.";
  return (
    <AuthCard
      title="Forgot password"
      description="Enter your organizer email to request recovery instructions."
      onSubmit={props.onSubmit}
      busy={submitting}
    >
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        startIcon={<Mail aria-hidden="true" className="size-5" />}
        required
        value={props.email}
        onChange={(event) => props.onEmailChange(event.currentTarget.value)}
        error={props.emailError}
      />
      {status === "sent" && (
        <InlineAlert severity="success">
          If an approved account exists for this email, recovery instructions
          will be sent.
        </InlineAlert>
      )}
      {error && <InlineAlert severity="error">{error}</InlineAlert>}
      <Button type="submit" busy={submitting}>
        Send recovery email
      </Button>
      <Button variant="secondary" onClick={props.onBackToSignIn}>
        Back to sign in
      </Button>
    </AuthCard>
  );
}
