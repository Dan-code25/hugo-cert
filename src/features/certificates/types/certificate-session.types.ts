export type CertificateStep = "setup" | "names" | "layout" | "preview";

export interface CertificateSessionState {
  ownerUserId: string | null;
  activeStep: CertificateStep;
  stepReadiness: Record<CertificateStep, boolean>;
  revision: number;
  hasWork: boolean;
}

export type CertificateStepResolution =
  | { step: CertificateStep; redirectedFrom: null; reason: null }
  | { step: CertificateStep; redirectedFrom: CertificateStep; reason: string };

export type CertificateSessionAction =
  | { type: "set_step"; step: CertificateStep }
  | {
      type: "record_work";
      userId: string;
      stepReadiness?: Partial<CertificateSessionState["stepReadiness"]>;
    }
  | { type: "set_step_readiness"; step: CertificateStep; ready: boolean }
  | { type: "reset_session" };

export interface CertificateSessionContextValue {
  state: CertificateSessionState;
  setStep(step: CertificateStep): void;
  recordWork(
    userId: string,
    stepReadiness?: Partial<CertificateSessionState["stepReadiness"]>,
  ): void;
  setStepReadiness(step: CertificateStep, ready: boolean): void;
  resolveStep(step: CertificateStep): CertificateStepResolution;
  resetSession(): void;
  registerObjectUrl(url: string): void;
  revokeObjectUrl(url: string): void;
}
