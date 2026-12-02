import { useRef, useState } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { SignInFieldErrors } from "@/features/auth/types/auth.types";

const messages = {
  invalid_credentials: "Check your email and password.",
  denied: "This account cannot sign in.",
  failed: "Could not sign in. Try again.",
};

export function useSignIn(onSuccess?: () => void) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<SignInFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const pending = useRef(false);

  async function submit() {
    if (pending.current) return;
    const trimmedEmail = email.trim();
    const errors: SignInFieldErrors = {};
    if (!trimmedEmail) errors.email = "Enter your email.";
    if (!password) errors.password = "Enter your password.";
    setFieldErrors(errors);
    setSubmitError(null);
    if (errors.email || errors.password) return;

    pending.current = true;
    setSubmitting(true);
    try {
      const result = await signIn(trimmedEmail, password);
      if (result === "signed_in") onSuccess?.();
      else setSubmitError(messages[result]);
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    submitting,
    fieldErrors,
    submitError,
    submit,
  };
}
