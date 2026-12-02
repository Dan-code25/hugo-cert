import type {
  CertificateSessionAction,
  CertificateSessionState,
  CertificateStep,
  CertificateStepResolution,
} from "@/features/certificates/types/certificate-session.types";

export const CERTIFICATE_STEPS = [
  "setup",
  "names",
  "layout",
  "preview",
] as const satisfies readonly CertificateStep[];

export const CERTIFICATE_STEP_LABELS = {
  setup: "Setup",
  names: "Names",
  layout: "Layout",
  preview: "Preview & Download",
} as const satisfies Record<CertificateStep, string>;

export const initialCertificateSessionState: CertificateSessionState = {
  ownerUserId: null,
  activeStep: "setup",
  stepReadiness: { setup: false, names: false, layout: false, preview: false },
  revision: 0,
  hasWork: false,
};

export function resolveAccessibleStep(
  state: CertificateSessionState,
  requestedStep: CertificateStep,
): CertificateStepResolution {
  for (const step of CERTIFICATE_STEPS) {
    if (step === requestedStep) break;
    if (!state.stepReadiness[step]) {
      return {
        step,
        redirectedFrom: requestedStep,
        reason: `Complete ${CERTIFICATE_STEP_LABELS[step]} before opening ${CERTIFICATE_STEP_LABELS[requestedStep]}.`,
      };
    }
  }

  return { step: requestedStep, redirectedFrom: null, reason: null };
}

export function certificateReducer(
  state: CertificateSessionState,
  action: CertificateSessionAction,
): CertificateSessionState {
  switch (action.type) {
    case "set_step": {
      const { step } = resolveAccessibleStep(state, action.step);
      return step === state.activeStep ? state : { ...state, activeStep: step };
    }
    case "record_work": {
      const userId = action.userId.trim();
      if (state.ownerUserId === null && !userId) return state;
      return {
        ...state,
        ownerUserId: state.ownerUserId ?? userId,
        hasWork: true,
        stepReadiness: { ...state.stepReadiness, ...action.stepReadiness },
        revision: state.revision + 1,
      };
    }
    case "set_step_readiness":
      return {
        ...state,
        stepReadiness: { ...state.stepReadiness, [action.step]: action.ready },
        revision: state.revision + 1,
      };
    case "reset_session":
      return {
        ...initialCertificateSessionState,
        revision: state.revision + 1,
      };
  }
}
