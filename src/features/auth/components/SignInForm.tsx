import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { TextField } from "@/components/ui/TextField";
import type {
  AuthCardProps,
  SignInFormProps,
} from "@/features/auth/types/auth-views.types";

export function AuthCard(props: AuthCardProps) {
  const { title, description, onSubmit, busy } = props;
  const Card = onSubmit ? "form" : "section";
  return (
    <Card
      aria-label={title}
      className="mx-auto grid w-full max-w-md min-w-0 gap-4 rounded-surface border border-divider bg-surface p-4 wrap-anywhere shadow-sm sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSubmit?.();
      }}
    >
      <header className="grid gap-2">
        <p className="text-sm text-muted">Hugo Certificate Generator</p>
        <h1 className="text-page">{title}</h1>
        <p className="text-muted">{description}</p>
      </header>
      {props.children}
    </Card>
  );
}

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
        required
        value={props.password}
        onChange={(event) => props.onPasswordChange(event.currentTarget.value)}
        error={props.fieldErrors?.password}
        trailing={
          <Button
            type="button"
            variant="secondary"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={props.onTogglePassword}
          >
            {showPassword ? "Hide" : "Show"}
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
