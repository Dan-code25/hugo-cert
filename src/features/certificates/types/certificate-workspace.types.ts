import type { ReactNode } from "react";
import type {
  CertificateSessionState,
  CertificateStep,
} from "@/features/certificates/types/certificate-session.types";

export type CertificateWorkspaceProps = {
  organizerEmail: string;
  activeStep: CertificateStep;
  stepReadiness: CertificateSessionState["stepReadiness"];
  redirectNotice: string | null;
  onSelectStep: (step: CertificateStep) => void;
  onSignOut: () => void;
  children?: ReactNode;
};
