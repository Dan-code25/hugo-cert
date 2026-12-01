import {
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  Minus,
  TriangleAlert,
} from "lucide-react";
import type { StatusBadgeProps } from "@/components/ui/types/status-badge.types";

const statuses = {
  neutral: { Icon: Minus, colors: "bg-surface-secondary text-muted" },
  checking: { Icon: Clock, colors: "bg-surface-secondary text-ink" },
  ready: { Icon: CircleCheck, colors: "bg-success-surface text-success" },
  warning: { Icon: TriangleAlert, colors: "bg-warning-surface text-warning" },
  blocked: { Icon: CircleX, colors: "bg-error-surface text-error" },
  excluded: { Icon: CircleMinus, colors: "bg-surface-secondary text-muted" },
};

export function StatusBadge({
  status,
  children,
  showIcon = true,
}: StatusBadgeProps) {
  const { Icon, colors } = statuses[status];

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-surface px-2 py-0.5 text-sm font-semibold wrap-anywhere ${colors}`}
    >
      {showIcon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
      <span className="min-w-0">{children}</span>
    </span>
  );
}
