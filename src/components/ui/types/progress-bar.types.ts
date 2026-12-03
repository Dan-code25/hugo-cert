export interface ProgressBarProps {
  phaseLabel: string;
  /** Stable phase name when the visible label includes a changing count. */
  phaseAnnouncement?: string;
  value?: number;
  max?: number;
  onCancel?: () => void;
  canceling?: boolean;
}
