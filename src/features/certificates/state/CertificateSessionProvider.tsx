import {
  createContext,
  useCallback,
  useEffect,
  useReducer,
  useRef,
} from "react";
import type { PropsWithChildren } from "react";
import {
  certificateReducer,
  initialCertificateSessionState,
  resolveAccessibleStep,
} from "@/features/certificates/state/certificate-reducer";
import type {
  CertificateSessionContextValue,
  CertificateStep,
} from "@/features/certificates/types/certificate-session.types";

export const CertificateSessionContext =
  createContext<CertificateSessionContextValue | null>(null);

export function CertificateSessionProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    certificateReducer,
    initialCertificateSessionState,
  );
  const objectUrls = useRef(new Set<string>());

  const setStep = useCallback((step: CertificateStep) => {
    dispatch({ type: "set_step", step });
  }, []);
  const recordWork = useCallback<CertificateSessionContextValue["recordWork"]>(
    (userId, stepReadiness) =>
      dispatch({ type: "record_work", userId, stepReadiness }),
    [],
  );
  const setStepReadiness = useCallback(
    (step: CertificateStep, ready: boolean) => {
      dispatch({ type: "set_step_readiness", step, ready });
    },
    [],
  );
  const resolveStep = (step: CertificateStep) =>
    resolveAccessibleStep(state, step);

  const registerObjectUrl = useCallback((url: string) => {
    objectUrls.current.add(url);
  }, []);
  const revokeObjectUrl = useCallback((url: string) => {
    if (objectUrls.current.delete(url)) URL.revokeObjectURL(url);
  }, []);
  const revokeAllObjectUrls = useCallback(() => {
    for (const url of objectUrls.current) revokeObjectUrl(url);
  }, [revokeObjectUrl]);

  const resetSession = useCallback(() => {
    revokeAllObjectUrls();
    dispatch({ type: "reset_session" });
  }, [revokeAllObjectUrls]);

  useEffect(() => revokeAllObjectUrls, [revokeAllObjectUrls]);

  return (
    <CertificateSessionContext
      value={{
        state,
        setStep,
        recordWork,
        setStepReadiness,
        resolveStep,
        resetSession,
        registerObjectUrl,
        revokeObjectUrl,
      }}
    >
      {children}
    </CertificateSessionContext>
  );
}
