import type { ComponentProps } from "react";

export type SelectFieldProps = Omit<
  ComponentProps<"select">,
  "aria-invalid"
> & {
  label: string;
  placeholder?: string;
  helpText?: string;
  error?: string;
};
