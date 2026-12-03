import { Award } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  CERTIFICATE_STEP_LABELS,
  CERTIFICATE_STEPS,
} from "@/features/certificates/state/certificate-reducer";
import type { CertificateWorkspaceProps } from "@/features/certificates/types/certificate-workspace.types";

const stepCopy = {
  setup: {
    instructions: "Prepare your artwork and choose how to create certificates.",
    fields: "Generation mode, template, and page size",
    action: "Continue to names",
  },
  names: {
    instructions: "Add the names that should appear on the certificates.",
    fields: "Name entry, CSV import, and participant review",
    action: "Continue to layout",
  },
  layout: {
    instructions: "Position and style names on the certificate artwork.",
    fields: "Name area and typography controls",
    action: "Preview certificates",
  },
  preview: {
    instructions: "Review certificates before generating files for download.",
    fields: "Certificate preview and download controls",
    action: "Generate certificates",
  },
};

export function CertificateWorkspace({
  organizerEmail,
  activeStep,
  stepReadiness,
  redirectNotice,
  onSelectStep,
  onSignOut,
  children,
}: CertificateWorkspaceProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const reasonId = `${id}-forward-reason`;
  const stepIndex = CERTIFICATE_STEPS.indexOf(activeStep);
  const firstIncomplete = CERTIFICATE_STEPS.findIndex(
    (step) => !stepReadiness[step],
  );
  const stepTitle = CERTIFICATE_STEP_LABELS[activeStep];
  const previousStep = CERTIFICATE_STEPS[stepIndex - 1];
  const nextStep = CERTIFICATE_STEPS[stepIndex + 1];
  const copy = stepCopy[activeStep];
  const blockedReason = nextStep
    ? stepReadiness[activeStep]
      ? undefined
      : `Complete ${stepTitle} before continuing to ${CERTIFICATE_STEP_LABELS[nextStep]}.`
    : "Certificate generation requires a validated preview and is unavailable in this phase.";

  const [navigation, setNavigation] = useState({
    step: activeStep,
    announcement: "",
  });
  if (navigation.step !== activeStep) {
    setNavigation({
      step: activeStep,
      announcement: `Step ${stepIndex + 1} of ${CERTIFICATE_STEPS.length}: ${stepTitle}`,
    });
  }
  useEffect(() => {
    if (navigation.announcement) headingRef.current?.focus();
  }, [navigation]);

  return (
    <>
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10 focus:flex focus:min-h-control focus:items-center focus:rounded-surface focus:bg-surface focus:px-4 focus:font-semibold focus:text-link"
      >
        Skip to main content
      </a>
      <header className="border-b border-divider bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3 font-semibold">
            <Award
              aria-hidden="true"
              className="size-9 shrink-0 rounded-surface bg-brand-tint p-2"
            />
            <span>Hugo Certificate Generator</span>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="text-sm wrap-anywhere text-muted">
              {organizerEmail}
            </span>
            <Button
              variant="secondary"
              className="shrink-0"
              onClick={onSignOut}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main
        id="workspace-main"
        tabIndex={-1}
        className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:gap-8 lg:py-8"
      >
        <div className="lg:hidden">
          <InlineAlert severity="info" role={undefined}>
            For more room, use a desktop viewport of 1024px or wider. You can
            keep working with the stacked controls below.
          </InlineAlert>
        </div>
        <nav aria-label="Certificate workflow steps">
          <ol role="list" className="grid gap-2 sm:grid-cols-4">
            {CERTIFICATE_STEPS.map((step, index) => {
              const current = step === activeStep;
              const locked =
                !current && firstIncomplete !== -1 && index > firstIncomplete;
              const ready = !locked && stepReadiness[step];
              const label = CERTIFICATE_STEP_LABELS[step];
              const statusId = `${id}-${step}-status`;
              const status = locked
                ? "Locked"
                : ready
                  ? "Complete"
                  : "Available";
              return (
                <li key={step}>
                  <Button
                    variant="secondary"
                    disabled={locked}
                    aria-current={current ? "step" : undefined}
                    aria-label={label}
                    aria-describedby={statusId}
                    onClick={() => onSelectStep(step)}
                    className="h-full w-full flex-wrap gap-x-3 gap-y-1 border-l-4 text-left aria-[current=step]:border-l-action aria-[current=step]:bg-brand-tint not-sm:justify-between sm:flex-col sm:items-start"
                  >
                    <span>
                      {index + 1}. {label}
                    </span>
                    <span id={statusId}>
                      <StatusBadge
                        status={ready ? "ready" : "neutral"}
                        showIcon={ready}
                      >
                        {current ? "Current step" : status}
                      </StatusBadge>
                    </span>
                  </Button>
                </li>
              );
            })}
          </ol>
        </nav>
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="text-step">
            {stepTitle}
          </h1>
          <p className="mt-2 text-muted">{copy.instructions}</p>
          <p aria-live="polite" aria-atomic="true" className="sr-only">
            {navigation.announcement}
          </p>
        </div>
        {redirectNotice && (
          <InlineAlert severity="info">{redirectNotice}</InlineAlert>
        )}
        <div className="rounded-(--panel-radius) border border-(--panel-border) bg-(--panel-background) p-6 sm:min-h-40">
          {children ?? (
            <p className="text-muted">{copy.fields} will appear here.</p>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          {previousStep && (
            <Button
              variant="secondary"
              onClick={() => onSelectStep(previousStep)}
            >
              Back
            </Button>
          )}
          <div className="flex flex-col gap-2 sm:ml-auto sm:items-end sm:text-right">
            <Button
              variant="primary"
              disabled={!!blockedReason}
              aria-describedby={blockedReason ? reasonId : undefined}
              onClick={nextStep ? () => onSelectStep(nextStep) : undefined}
            >
              {copy.action}
            </Button>
            {blockedReason && (
              <p id={reasonId} className="text-sm text-muted">
                {blockedReason}
              </p>
            )}
          </div>
        </div>
        <footer className="border-t border-divider pt-4 text-sm text-muted">
          Work stays in this tab. Download before closing; refreshing clears
          your work.
        </footer>
      </main>
    </>
  );
}
