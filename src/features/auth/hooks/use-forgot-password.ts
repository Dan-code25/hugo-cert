import { useRef, useState } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { ForgotPasswordFormProps } from "@/features/auth/types/auth-views.types";

export function useForgotPassword() {
  const { requestPasswordRecovery } = useAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    ForgotPasswordFormProps["status"] | "invalid"
  >("idle");
  const pending = useRef(false);

  async function submit() {
    if (pending.current) return;
    const address = email.trim();
    if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(address)) {
      setStatus("invalid");
      return;
    }
    pending.current = true;
    setStatus("submitting");
    try {
      const base = import.meta.env.BASE_URL;
      const path =
        base.startsWith("/") && base !== "/" ? base : location.pathname;
      const redirectTo = new URL(path, location.origin).href;
      const result = await requestPasswordRecovery(address, redirectTo);
      setStatus(result.status);
    } catch {
      setStatus("failed");
    } finally {
      pending.current = false;
    }
  }

  return {
    email,
    emailError:
      status === "invalid" ? "Enter a valid email address." : undefined,
    status: status === "invalid" ? "idle" : status,
    onEmailChange: setEmail,
    onSubmit: submit,
  } satisfies Omit<ForgotPasswordFormProps, "onBackToSignIn">;
}
