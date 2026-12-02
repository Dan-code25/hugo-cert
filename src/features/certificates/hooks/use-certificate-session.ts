import { useContext } from "react";
import { CertificateSessionContext } from "@/features/certificates/state/CertificateSessionProvider";

export function useCertificateSession() {
  const session = useContext(CertificateSessionContext);
  if (!session)
    throw new Error(
      "useCertificateSession requires a CertificateSessionProvider.",
    );
  return session;
}
