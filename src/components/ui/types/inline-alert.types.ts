import type { AriaRole, ReactNode } from "react";

export type InlineAlertProps = {
  severity: "info" | "success" | "warning" | "error";
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  role?: AriaRole | undefined;
};
