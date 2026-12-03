import { Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import type { FileDropZoneProps } from "@/components/ui/types/file-drop-zone.types";

export function FileDropZone({
  label,
  description,
  accept,
  buttonLabel,
  status = "idle",
  acceptedSummary,
  error,
  disabled,
  onFileSelect,
}: FileDropZoneProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inspecting = status === "inspecting";
  const accepted = status === "accepted";
  const blocked = disabled || inspecting;
  const describedBy =
    [description && `${id}-hint`, error && `${id}-error`]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className={`min-w-0 space-y-3 rounded-surface border border-dashed p-4 wrap-anywhere ${
        isDragging && !blocked
          ? "border-ink bg-surface-secondary"
          : "border-control-border bg-surface"
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!event.dataTransfer.types.includes("Files")) return;
        event.dataTransfer.dropEffect = blocked ? "none" : "copy";
        setIsDragging(!blocked);
      }}
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node && event.currentTarget.contains(next))) {
          setIsDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        const file = event.dataTransfer.files[0];
        if (!blocked && file) onFileSelect(file);
      }}
    >
      <p id={`${id}-label`} className="font-semibold">
        {label}
      </p>
      {description && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {description}
        </p>
      )}
      <input
        ref={inputRef}
        hidden
        type="file"
        accept={accept}
        disabled={blocked}
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!blocked && file) onFileSelect(file);
        }}
      />
      <Button
        variant={accepted ? "secondary" : "primary"}
        className={`max-w-full ${accepted ? "enabled:bg-surface-secondary enabled:hover:bg-divider/60" : ""}`}
        disabled={blocked}
        aria-describedby={describedBy}
        onClick={() => inputRef.current?.click()}
      >
        <Upload aria-hidden="true" className="size-4 shrink-0" />
        <span>
          {buttonLabel ?? (accepted ? "Replace file" : "Choose file")}
        </span>
      </Button>
      <p role="status" className="text-sm text-muted empty:m-0">
        {inspecting ? "Inspecting file…" : accepted && acceptedSummary}
      </p>
      {error && (
        <div id={`${id}-error`}>
          <InlineAlert severity="error">{error}</InlineAlert>
        </div>
      )}
    </div>
  );
}
