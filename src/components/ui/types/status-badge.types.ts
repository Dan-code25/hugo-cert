export type StatusBadgeProps = {
  status: "neutral" | "checking" | "ready" | "warning" | "blocked" | "excluded";
  children: string;
  showIcon?: boolean;
};
