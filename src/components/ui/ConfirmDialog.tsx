import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/Button";
import type { ConfirmDialogProps } from "@/components/ui/types/confirm-dialog.types";

export function ConfirmDialog({
  open,
  title,
  description,
  lossSummary,
  retainedSummary,
  confirmLabel,
  cancelLabel = "Cancel",
  confirmVariant = "destructive",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const trigger = document.activeElement;
    if (!dialog.open) dialog.showModal();
    const initialFocus = cancelRef.current?.disabled ? titleRef : cancelRef;
    initialFocus.current?.focus();

    // Restore focus after React's DOM update and selection restoration.
    return () => {
      if (dialog.open) dialog.close();
      if (
        (trigger instanceof HTMLElement || trigger instanceof SVGElement) &&
        trigger.isConnected
      ) {
        trigger.focus();
      }
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClose={({ currentTarget: dialog }) => {
        if (!open || dialog.open) return;
        if (busy) {
          dialog.showModal();
          titleRef.current?.focus();
        } else {
          onCancel();
        }
      }}
      className="m-auto max-h-[calc(100%_-_2rem)] w-lg max-w-[calc(100%_-_2rem)] overflow-y-auto rounded-surface border border-divider bg-surface p-4 wrap-anywhere text-ink backdrop:bg-ink/50 sm:p-6"
    >
      <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-step">
        {title}
      </h2>
      <div id={descriptionId} className="mt-2 space-y-2 text-muted">
        <p>{description ?? lossSummary}</p>
        {retainedSummary && <p>{retainedSummary}</p>}
      </div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button
          ref={cancelRef}
          variant="secondary"
          disabled={busy}
          onClick={onCancel}
          className="max-w-full"
        >
          {cancelLabel}
        </Button>
        <Button
          variant={confirmVariant}
          busy={busy}
          onClick={onConfirm}
          className="max-w-full"
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
