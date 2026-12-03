import { Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { TextField } from "@/components/ui/TextField";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { PasswordVisibilityButton } from "@/features/auth/components/PasswordVisibilityButton";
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
        startIcon={<Mail aria-hidden="true" className="size-5" />}
        required
        value={props.email}
        onChange={(event) => props.onEmailChange(event.currentTarget.value)}
        error={props.fieldErrors?.email}
      />
      <div className="grid min-w-0 gap-1">
        <TextField
          label="Password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          startIcon={<Lock aria-hidden="true" className="size-5" />}
          required
          value={props.password}
          onChange={(event) =>
            props.onPasswordChange(event.currentTarget.value)
          }
          error={props.fieldErrors?.password}
          endAdornment={
            <PasswordVisibilityButton
              label="Show password"
              showPassword={showPassword}
              onTogglePassword={props.onTogglePassword}
              disabled={submitting}
            />
          }
        />
        {onForgotPassword && (
          <button
            type="button"
            disabled={submitting}
            onClick={onForgotPassword}
            className="min-h-(--control-min-height) justify-self-end rounded-(--control-radius) px-2 text-sm font-semibold text-link underline decoration-ink/40 underline-offset-4 enabled:cursor-pointer enabled:hover:decoration-ink disabled:cursor-not-allowed disabled:text-muted"
          >
            Forgot password?
          </button>
        )}
      </div>
      {submitError && <InlineAlert severity="error">{submitError}</InlineAlert>}
      <Button type="submit" busy={submitting} className="w-full">
        Sign in
      </Button>
    </AuthCard>
  );
}
