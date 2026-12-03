import type { ReactNode } from "react";
import type { AuthContextValue } from "@/features/auth/types/auth.types";
import type { ResetPasswordFormProps } from "@/features/auth/types/auth-views.types";

export type AppProvidersProps = { children: ReactNode };
export type ResetScreenProps = Pick<
  ResetPasswordFormProps,
  "mode" | "status" | "onBackToSignIn"
> & {
  onUpdatePassword: AuthContextValue["updatePassword"];
};
export type SignInScreenProps = {
  notice?: string;
  onForgotPassword: () => void;
  onSignedIn: () => void;
};
