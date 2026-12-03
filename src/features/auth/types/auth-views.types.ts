import type { ReactNode } from "react";
import type {
  PasswordSetup,
  PasswordUpdateResult,
  RecoveryResult,
  SignInFieldErrors,
} from "@/features/auth/types/auth.types";

export type AuthCardProps = {
  title: string;
  description: string;
  children: ReactNode;
  onSubmit?: () => void;
  busy?: boolean;
};

type EmailFields = { email: string; onEmailChange: (value: string) => void };
type PasswordFields = {
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onTogglePassword: () => void;
};
export type PasswordVisibilityButtonProps = Pick<
  PasswordFields,
  "showPassword" | "onTogglePassword"
> & { label: string; disabled?: boolean };

export type SignInFormProps = EmailFields &
  PasswordFields & {
    onSubmit: () => void;
    title?: string;
    description?: string;
    notice?: string;
    fieldErrors?: SignInFieldErrors;
    submitError?: string | null;
    submitting?: boolean;
    onForgotPassword?: () => void;
  };
export type ForgotPasswordFormProps = EmailFields & {
  status: "idle" | "submitting" | RecoveryResult["status"];
  emailError?: string;
  onSubmit: () => void;
  onBackToSignIn: () => void;
};
export type SavePassword = (
  password: string,
) => Promise<PasswordUpdateResult | undefined>;

export type ResetPasswordFormProps = PasswordFields & {
  mode: PasswordSetup;
  status: "idle" | "validating" | "submitting";
  confirmPassword: string;
  fieldErrors?: Partial<Record<"password" | "confirmPassword", string>>;
  submitError?:
    Extract<PasswordUpdateResult, { status: "failed" }>["reason"] | null;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onBackToSignIn: () => void;
};
export type LinkProblemViewProps = {
  message?: string;
  onBackToSignIn: () => void;
} & ({ flow: "invite" } | { flow: "recovery"; onRequestRecovery: () => void });
