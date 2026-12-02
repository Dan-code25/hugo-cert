import { Eye, EyeOff } from "lucide-react";
import type { PasswordVisibilityButtonProps } from "@/features/auth/types/auth-views.types";

export function PasswordVisibilityButton(props: PasswordVisibilityButtonProps) {
  const { label, showPassword, onTogglePassword, disabled } = props;
  const Icon = showPassword ? EyeOff : Eye;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={showPassword}
      disabled={disabled}
      onClick={onTogglePassword}
      className="grid min-h-(--control-min-height) min-w-(--control-min-height) place-items-center rounded-(--control-radius) text-ink enabled:cursor-pointer enabled:hover:text-muted focus-visible:outline-offset-[-2px] focus-visible:shadow-none disabled:cursor-not-allowed disabled:text-muted"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
