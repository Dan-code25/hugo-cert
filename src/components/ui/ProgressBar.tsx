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
          aria-valuemin={measurable ? 0 : undefined}
          aria-valuenow={current}
          aria-valuemax={measurable ? max : undefined}
          aria-valuetext={count}
          className="h-3 overflow-hidden rounded-full border border-ink bg-ink"
        >
          {current !== undefined ? (
            <div
              className="h-full bg-action"
              style={{ width: `${(current / max) * 100}%` }}
            />
          ) : (
            <div className="h-full bg-[repeating-linear-gradient(-45deg,var(--color-action)_0_10px,var(--color-ink)_10px_20px)]" />
          )}
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {canceling ? "Canceling…" : phaseAnnouncement}
        </p>
      </div>
      {onCancel && (
        <Button variant="destructive" busy={canceling} onClick={onCancel}>
          {canceling ? "Canceling…" : "Cancel"}
        </Button>
      )}
    </div>
  );
}
