import { useId } from "react";
import type { CheckboxProps } from "@/components/ui/types/checkbox.types";

export function Checkbox({
  id,
  label,
  ariaLabel,
  description,
  error,
  "aria-describedby": describedBy,
  className = "",
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const accessibleDescription = [errorId, descriptionId, describedBy]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-w-0 wrap-anywhere">
      <label
        htmlFor={inputId}
        className="inline-flex min-h-(--control-min-height) min-w-(--control-min-height) cursor-pointer items-center gap-2 py-2 text-sm font-medium has-disabled:cursor-not-allowed has-disabled:text-muted"
      >
        <input
          {...props}
          id={inputId}
          type="checkbox"
          aria-label={ariaLabel}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={accessibleDescription || undefined}
          className={`size-5 shrink-0 cursor-[inherit] accent-ink ${className}`}
        />
        {label}
      </label>
      {error && (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      )}
      {description && (
        <p id={descriptionId} className="text-sm text-muted">
          {description}
        </p>
      )}
    </div>
  );
}
