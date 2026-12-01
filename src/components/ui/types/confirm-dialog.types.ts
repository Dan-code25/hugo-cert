export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: "destructive" | "primary";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
} & (
  | { description: string; lossSummary?: never; retainedSummary?: never }
  | { description?: never; lossSummary: string; retainedSummary?: string }
);
