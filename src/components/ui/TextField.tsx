import { useId } from "react";
import type { TextFieldProps } from "@/components/ui/types/text-field.types";

export function TextField({
  id,
  label,
  helpText,
  unit,
  error,
  trailing,
  "aria-describedby": describedBy,
  className = "",
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const helpId = helpText ? `${inputId}-help` : undefined;
  const unitId = unit ? `${inputId}-unit` : undefined;
  const description = [errorId, helpId, unitId, describedBy]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={inputId} className="text-sm font-medium wrap-anywhere">
        {label}
      </label>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <input
          {...props}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={description || undefined}
          className={`min-h-(--control-min-height) min-w-0 flex-1 rounded-(--control-radius) border border-(--field-border) bg-(--field-background) px-3 py-2 text-base aria-invalid:border-(--field-invalid-border) disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-muted read-only:bg-surface-secondary ${className}`}
        />
        {unit && (
          <span
            id={unitId}
            className="shrink-0 text-sm whitespace-nowrap text-muted"
          >
            {unit}
          </span>
        )}
        {trailing != null && (
          <div className="max-w-full shrink-0">{trailing}</div>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-sm wrap-anywhere text-error">
          {error}
        </p>
      )}
      {helpText && (
        <p id={helpId} className="text-sm wrap-anywhere text-muted">
          {helpText}
        </p>
      )}
    </div>
  );
}
