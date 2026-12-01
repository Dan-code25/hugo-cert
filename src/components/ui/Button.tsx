import { LoaderCircle } from "lucide-react";
import type { ButtonProps } from "@/components/ui/types/button.types";

const variants = {
  primary:
    "border-(--primary-button-border) bg-(--primary-button-background) text-(--primary-button-text)",
  secondary:
    "border-(--secondary-button-border) bg-(--secondary-button-background) text-(--secondary-button-text)",
  destructive: "border-error bg-error-surface text-error",
};

export function Button({
  variant = "primary",
  type = "button",
  busy,
  disabled,
  iconOnly,
  children,
  onClick,
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={busy ? "button" : type}
      disabled={disabled}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={(event) => {
        if (busy) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClick?.(event);
      }}
      className={`inline-flex min-h-(--control-min-height) min-w-(--control-min-height) items-center justify-center gap-2 rounded-(--control-radius) border py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-control-border disabled:bg-surface-secondary disabled:text-muted ${variants[variant]} ${iconOnly ? "p-2" : "px-4"} ${busy ? "cursor-wait" : "enabled:cursor-pointer enabled:hover:brightness-95 enabled:active:brightness-90"} ${className}`}
    >
      {busy && (
        <LoaderCircle
          aria-hidden="true"
          className="size-4 shrink-0 motion-safe:animate-spin"
        />
      )}
      {!(busy && iconOnly) && children}
    </button>
  );
}
