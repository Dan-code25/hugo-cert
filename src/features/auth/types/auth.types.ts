export type AuthStatus =
  | "initializing"
  | "authenticated"
  | "unauthenticated"
  | "expired"
  | "unconfigured";
export type AuthUser = { id: string; email: string };
export type PasswordSetup = "invite" | "recovery";
export type LinkProblem = { flow: PasswordSetup; message: string };
export type AuthState = { status: AuthStatus; user: AuthUser | null };
export type SignInFieldErrors = Partial<Record<"email" | "password", string>>;
export type SignInResult =
  "signed_in" | "invalid_credentials" | "denied" | "failed";
export type RecoveryResult = { status: "sent" | "rate_limited" | "failed" };
type PasswordFailure =
  "weak_password" | "same_password" | "session_expired" | "failed";
export type PasswordUpdateResult =
  | { status: "updated"; remoteSignOutConfirmed: boolean }
  | { status: "failed"; reason: PasswordFailure };
export type LiveSessionResult =
  | { status: "valid"; user: AuthUser }
  | { status: "expired_or_denied"; reason: string }
  | { status: "network_error"; message: string };
export type SignOutResult =
  { remoteConfirmed: true } | { remoteConfirmed: false; error: string };

export interface AuthContextValue extends AuthState {
  passwordSetup: PasswordSetup | null;
  linkProblem: LinkProblem | null;
  signIn(email: string, password: string): Promise<SignInResult>;
  requestPasswordRecovery(
    email: string,
    redirectTo?: string,
  ): Promise<RecoveryResult>;
  updatePassword(password: string): Promise<PasswordUpdateResult>;
  verifyLiveSession(): Promise<LiveSessionResult>;
  signOut(): Promise<SignOutResult>;
  clearLinkProblem(): void;
  clearPasswordSetup(): void;
}
