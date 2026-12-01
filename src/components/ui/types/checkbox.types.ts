import type { ComponentProps } from "react";

export type CheckboxProps = Omit<
  ComponentProps<"input">,
  "children" | "type" | "aria-label" | "aria-invalid"
> & {
  label: string;
  ariaLabel?: string;
  description?: string;
  error?: string;
};
