import { useId } from "react";
import type { SelectFieldProps } from "@/components/ui/types/select-field.types";

export function SelectField({
  id,
  label,
  placeholder,
  helpText,
  error,
  children,
  "aria-describedby": describedBy,
  className = "",
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = error ? `${selectId}-error` : undefined;
  const helpId = helpText ? `${selectId}-help` : undefined;
  const description = [errorId, helpId, describedBy].filter(Boolean).join(" ");

  return (
    <div className="grid min-w-0 gap-2 wrap-anywhere">
      <label htmlFor={selectId} className="text-sm font-medium">
        {label}
      </label>
      <select
        {...props}
        id={selectId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={description || undefined}
        className={`min-h-(--control-min-height) w-full min-w-0 rounded-(--control-radius) border border-(--field-border) bg-(--field-background) px-3 py-2 text-base aria-invalid:border-(--field-invalid-border) disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:text-muted ${className}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      )}
      {helpText && (
        <p id={helpId} className="text-sm text-muted">
          {helpText}
        </p>
      )}
    </div>
  );
}
