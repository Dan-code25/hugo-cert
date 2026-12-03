import type { ReactNode } from "react";
import type {
  ResetPasswordFormProps,
  SavePassword,
  SignInFormProps,
} from "@/features/auth/types/auth-views.types";

export type AppProvidersProps = { children: ReactNode };
export type ResetProps = Pick<
  ResetPasswordFormProps,
  "mode" | "status" | "onBackToSignIn"
> & {
  onSave: SavePassword;
};
export type SignInProps = Pick<
  SignInFormProps,
  "title" | "description" | "notice" | "onForgotPassword"
>;
