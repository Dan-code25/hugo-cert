import { useId } from "react";
import type { TextFieldProps } from "@/components/ui/types/text-field.types";

export function TextField({
  id,
  label,
  helpText,
  unit,
  error,
  startIcon,
  endAdornment,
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
  const hasEndAdornment =
    endAdornment != null && typeof endAdornment !== "boolean";
  const hasStartIcon = startIcon != null && typeof startIcon !== "boolean";
  const hasAdornments = hasStartIcon || hasEndAdornment;
  const input = (
    <input
      {...props}
      id={inputId}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={description || undefined}
      className={`min-h-(--control-min-height) min-w-0 rounded-(--control-radius) border border-(--field-border) bg-(--field-background) py-2 text-base aria-invalid:border-(--field-invalid-border) disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-muted read-only:bg-surface-secondary ${hasAdornments ? "w-full" : "flex-1"} ${hasStartIcon ? "pl-11" : "pl-3"} ${hasEndAdornment ? "pr-12" : "pr-3"} ${className}`}
    />
  );

  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={inputId} className="text-sm font-medium wrap-anywhere">
        {label}
      </label>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {hasAdornments ? (
          <div className="relative min-w-0 flex-1">
            {hasStartIcon && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 flex w-5 items-center justify-center text-muted"
              >
                {startIcon}
              </span>
            )}
            {input}
            {hasEndAdornment && (
              <div className="absolute inset-y-0 right-0 flex items-center">
                {endAdornment}
              </div>
            )}
          </div>
        ) : (
          input
        )}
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
