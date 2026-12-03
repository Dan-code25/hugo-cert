import type { ComponentProps, ReactNode } from "react";

export type TextFieldProps = Omit<
  ComponentProps<"input">,
  "children" | "aria-invalid"
> & {
  label: string;
  helpText?: string;
  unit?: string;
  error?: string;
  endAdornment?: ReactNode;
  trailing?: ReactNode;
};
