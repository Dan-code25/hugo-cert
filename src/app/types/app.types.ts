import type { ReactNode } from "react";
import type { PasswordUpdateResult } from "@/features/auth/types/auth.types";
import type { ResetPasswordFormProps } from "@/features/auth/types/auth-views.types";

export type AppProvidersProps = { children: ReactNode };
export type ResetProps = Pick<
  ResetPasswordFormProps,
  "mode" | "status" | "onBackToSignIn"
> & {
  onSave(password: string): Promise<PasswordUpdateResult | undefined>;
};
export type SignInProps = {
  notice?: string;
  onForgotPassword: () => void;
  onSignedIn: () => void;
};
