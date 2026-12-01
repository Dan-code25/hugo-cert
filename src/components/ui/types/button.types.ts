import type { ComponentProps } from "react";

export type ButtonProps = Omit<
  ComponentProps<"button">,
  "aria-label" | "aria-busy" | "aria-disabled"
> & {
  variant?: "primary" | "secondary" | "destructive";
  busy?: boolean;
} & (
    | { iconOnly: true; "aria-label": string }
    | { iconOnly?: false; "aria-label"?: string }
  );
