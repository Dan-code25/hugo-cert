import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { TextField } from "@/components/ui/TextField";
import { AuthCard } from "@/features/auth/components/AuthCard";
import type { SignInFormProps } from "@/features/auth/types/auth-views.types";

export function SignInForm(props: SignInFormProps) {
  const { showPassword, submitting, notice, submitError, onForgotPassword } =
    props;
  return (
    <AuthCard
      title={props.title ?? "Sign in"}
      description={props.description ?? "Sign in with your organizer account."}
      onSubmit={props.onSubmit}
      busy={submitting}
    >
      {notice && <InlineAlert severity="info">{notice}</InlineAlert>}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        required
        value={props.email}
        onChange={(event) => props.onEmailChange(event.currentTarget.value)}
        error={props.fieldErrors?.email}
      />
      <TextField
        label="Password"
        name="password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        className="basis-32"
        required
        value={props.password}
        onChange={(event) => props.onPasswordChange(event.currentTarget.value)}
        error={props.fieldErrors?.password}
        trailing={
          <Button
            type="button"
            variant="secondary"
            aria-pressed={showPassword}
            onClick={props.onTogglePassword}
          >
            Show password
          </Button>
        }
      />
      {submitError && <InlineAlert severity="error">{submitError}</InlineAlert>}
      <Button type="submit" busy={submitting}>
        Sign in
      </Button>
      {onForgotPassword && (
        <Button variant="secondary" onClick={onForgotPassword}>
          Forgot password?
        </Button>
      )}
    </AuthCard>
  );
}
