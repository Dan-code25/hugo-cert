import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { InlineAlertProps } from "@/components/ui/types/inline-alert.types";

const severities = {
  info: {
    Icon: Info,
    colors: "border-control-border bg-surface-secondary text-ink",
  },
  success: {
    Icon: CircleCheck,
    colors: "border-success bg-success-surface text-success",
  },
  warning: {
    Icon: TriangleAlert,
    colors: "border-warning bg-warning-surface text-warning",
  },
  error: {
    Icon: CircleAlert,
    colors: "border-error bg-error-surface text-error",
  },
};

export function InlineAlert(props: InlineAlertProps) {
  const { severity, title, children, action } = props;
  const { Icon, colors } = severities[severity];
  // An explicitly undefined role leaves the notice static.
  const role =
    "role" in props ? props.role : severity === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`flex items-start gap-3 rounded-surface border p-4 wrap-anywhere ${colors}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
        {action != null && typeof action !== "boolean" && (
          <div className="mt-2">{action}</div>
        )}
      </div>
    </div>
  );
}
