import type { AppProvidersProps } from "@/app/types/app.types";
import { AuthProvider } from "@/features/auth/state/AuthProvider";
import { CertificateSessionProvider } from "@/features/certificates/state/CertificateSessionProvider";

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <AuthProvider>
      <CertificateSessionProvider>{children}</CertificateSessionProvider>
    </AuthProvider>
  );
}
