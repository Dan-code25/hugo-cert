import { useEffect, useEffectEvent, useState } from "react";
import { useCertificateSession } from "@/features/certificates/hooks/use-certificate-session";
import { CERTIFICATE_STEPS } from "@/features/certificates/state/certificate-reducer";
import type { CertificateStep } from "@/features/certificates/types/certificate-session.types";

function writeStep(step: CertificateStep, replace = true) {
  const url = new URL(location.href);
  url.searchParams.set("step", step);
  if (url.href === location.href) return;
  if (replace) history.replaceState(history.state, "", url);
  else history.pushState(history.state, "", url);
}

export function useStepHistory(workspaceActive: boolean) {
  const { state, resolveStep, setStep } = useCertificateSession();
  const { activeStep, hasWork } = state;
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null);

  function selectStep(requested: CertificateStep, replace = false) {
    const { step, reason } = resolveStep(requested);
    setStep(step);
    setRedirectNotice(reason);
    writeStep(step, replace || step === activeStep);
  }

  function resetStepHistory() {
    writeStep("setup");
    setRedirectNotice(null);
  }

  const syncFromLocation = useEffectEvent((opening: boolean) => {
    if (!workspaceActive) return;
    if (opening && hasWork) {
      writeStep(activeStep);
      return;
    }
    const requested = new URLSearchParams(location.search).get("step");
    selectStep(
      CERTIFICATE_STEPS.find((step) => step === requested) ?? "setup",
      true,
    );
  });

  useEffect(() => {
    if (!workspaceActive) return;
    let active = true;
    queueMicrotask(() => {
      if (active) syncFromLocation(true);
    });
    const onPopState = () => syncFromLocation(false);
    window.addEventListener("popstate", onPopState);
    return () => {
      active = false;
      window.removeEventListener("popstate", onPopState);
    };
  }, [workspaceActive]);

  return { redirectNotice, selectStep, resetStepHistory };
}
