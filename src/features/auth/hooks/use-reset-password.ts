import { useState } from "react";
import type {
  ResetPasswordFormProps,
  SavePassword,
} from "@/features/auth/types/auth-views.types";

const passwordSymbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

export function useResetPassword(onSave: SavePassword) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] =
    useState<ResetPasswordFormProps["fieldErrors"]>();
  const [submitError, setSubmitError] =
    useState<ResetPasswordFormProps["submitError"]>();

  async function submit() {
    const characters = [...password];
    const strong =
      characters.length >= 8 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /[0-9]/.test(password) &&
      characters.some((character) => passwordSymbols.includes(character));
    const errors: ResetPasswordFormProps["fieldErrors"] = {};
    if (!strong) errors.password = "Use the password requirements below.";
    if (password !== confirmPassword)
      errors.confirmPassword = "Enter the same password again.";
    setFieldErrors(errors);
    setSubmitError(null);
    if (errors.password || errors.confirmPassword) return;
    const result = await onSave(password);
    if (result?.status === "failed") setSubmitError(result.reason);
  }

  return {
    password,
    confirmPassword,
    showPassword,
    fieldErrors,
    submitError,
    onPasswordChange: setPassword,
    onConfirmPasswordChange: setConfirmPassword,
    onTogglePassword: () => setShowPassword((visible) => !visible),
    onSubmit: submit,
  };
}
