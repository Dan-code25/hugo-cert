export interface FileDropZoneProps {
  label: string;
  description?: string;
  accept?: string;
  buttonLabel?: string;
  status?: "idle" | "inspecting" | "accepted" | "rejected";
  acceptedSummary?: string;
  error?: string;
  disabled?: boolean;
  onFileSelect: (file: File) => void;
}
