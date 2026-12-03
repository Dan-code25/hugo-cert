import { Button } from "@/components/ui/Button";
import type { ProgressBarProps } from "@/components/ui/types/progress-bar.types";

export function ProgressBar({
  phaseLabel,
  phaseAnnouncement = phaseLabel,
  value = NaN,
  max = 0,
  onCancel,
  canceling,
}: ProgressBarProps) {
  const measurable = Number.isFinite(value) && Number.isFinite(max) && max > 0;
  const current = measurable ? Math.max(0, Math.min(value, max)) : undefined;
  const count = measurable ? `${current} of ${max}` : undefined;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1 basis-48 space-y-2 wrap-anywhere">
        <p className="text-sm font-semibold">
          {phaseLabel}
          {count && <span className="ml-2 text-muted">{count}</span>}
        </p>
        <div
          role="progressbar"
          aria-label={phaseAnnouncement}
          aria-valuenow={current}
          aria-valuemax={measurable ? max : undefined}
          aria-valuetext={count}
          className="h-3 overflow-hidden rounded-full border border-control-border bg-surface-secondary"
        >
          {current !== undefined ? (
            <div
              className="h-full bg-ink"
              style={{ width: `${(current / max) * 100}%` }}
            />
          ) : (
            <div className="h-full bg-[repeating-linear-gradient(135deg,var(--color-ink)_0_4px,transparent_4px_8px)]" />
          )}
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {canceling ? "Canceling…" : phaseAnnouncement}
        </p>
      </div>
      {onCancel && (
        <Button variant="secondary" busy={canceling} onClick={onCancel}>
          {canceling ? "Canceling…" : "Cancel"}
        </Button>
      )}
    </div>
  );
}
