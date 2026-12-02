import { createContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";
import type { AuthError, GoTrueClient, User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
  AuthContextValue,
  AuthState,
  LinkProblem,
  PasswordSetup,
} from "@/features/auth/types/auth.types";

export const AuthContext = createContext<AuthContextValue | null>(null);
const signedOut: AuthState = { status: "unauthenticated", user: null };
const expired: AuthState = { status: "expired", user: null };
const verifyFailed = {
  status: "network_error",
  message: "Could not verify access. Try again.",
} as const;
const revokeFailed = {
  remoteConfirmed: false,
  error: "Remote sign-out could not be confirmed.",
} as const;
const linkErrors = ["error", "error_code", "error_description"];
const linkMessage = "This link is invalid or has expired.";
const credentials = ["access_token", "refresh_token", "token_hash", "code"];
const authKeys =
  "expires_at expires_in token_type provider_token provider_refresh_token sb_flow_id"
    .split(" ")
    .concat(credentials, linkErrors);
const deniedCodes =
  /^(bad_jwt|invalid_jwt|jwt_expired|session_(expired|not_found)|user_(not_found|banned)|refresh_token_(not_found|already_used))$/;

function getSetupMode(type: string | null): PasswordSetup | null {
  return type === "invite" || type === "recovery" ? type : null;
}

function cleanParams(raw: string) {
  const params = new URLSearchParams(raw);
  const flow = getSetupMode(params.get("type"));
  if (!flow && !authKeys.some((key) => params.has(key))) return raw;
  if (flow) params.delete("type");
  for (const key of authKeys) params.delete(key);
  return params.toString();
}

function accessDenied({ status = 0, name, code = "" }: AuthError) {
  if (status >= 500) return false;
  if (status === 401 || status === 403) return true;
  return name === "AuthSessionMissingError" || deniedCodes.test(code);
}

function organizer(user?: User | null) {
  return user?.email ? { id: user.id, email: user.email } : null;
}

async function callAuth<T>(operation: (auth: GoTrueClient) => Promise<T>) {
  try {
    return await operation(getSupabaseClient().auth);
  } catch {
    return undefined;
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const configured = isSupabaseConfigured();
  const status = configured ? "initializing" : "unconfigured";
  const [state, setState] = useState<AuthState>({ status, user: null });
  const [setup, setSetup] = useState<PasswordSetup | null>(null);
  const [linkProblem, setLinkProblem] = useState<LinkProblem | null>(null);
  const epoch = useRef({ value: 0 });
  const sessionToken = useRef<string | undefined>(undefined);
  const pendingRevocation = useRef<string | undefined>(undefined);
  const signingOut = useRef(false);

  useEffect(() => {
    if (!configured) return;
    const initial = new URL(window.location.href);
    const hash = initial.hash.slice(1);
    const params = new URLSearchParams(initial.search + "&" + hash);
    const flow = getSetupMode(params.get("type"));
    const hasError = linkErrors.some((key) => params.has(key));
    const callback = hasError || credentials.some((key) => params.has(key));
    const auth = getSupabaseClient().auth;
    const version = epoch.current;
    const attempt = version.value;
    let active = true;
    let unsubscribe = () => {};

    async function initialize() {
      const initialized = await auth.initialize().catch(() => undefined);
      if (!active) return;
      const url = new URL(window.location.href);
      const samePath = url.pathname === initial.pathname;
      const hadCode = initial.searchParams.has("code");
      // The SDK itself removes the query code after a successful exchange.
      const exchanged = samePath && hadCode && !url.searchParams.has("code");
      const hasAuthParams = flow || authKeys.some((key) => params.has(key));
      if (samePath && hasAuthParams) {
        url.search = cleanParams(url.search);
        url.hash = cleanParams(url.hash.slice(1) || hash);
        window.history.replaceState(window.history.state, "", url);
      }
      const token = params.get("access_token");
      const mode = flow ?? "recovery";
      const invalid =
        hasError || !initialized || initialized.error || (!token && !exchanged);
      const resolveCallback = (valid: boolean) => {
        if (!callback || attempt !== version.value) return;
        setSetup(valid ? mode : null);
        if (!valid) setLinkProblem({ flow: mode, message: linkMessage });
      };
      if (invalid) resolveCallback(false);
      if (!initialized) {
        setState((prev) => (prev.status === "initializing" ? signedOut : prev));
        return;
      }

      const { data } = auth.onAuthStateChange((event, session) => {
        if (!active || signingOut.current || event === "USER_UPDATED") return;
        // Recovery events can arrive from other tabs. Only this tab's URL can open setup.
        if (event === "PASSWORD_RECOVERY") return;
        const user = organizer(session?.user);
        const initialSession = event === "INITIAL_SESSION";
        if (!initialSession || attempt === version.value)
          sessionToken.current = session?.access_token;
        const linked = exchanged || token === session?.access_token;
        if (initialSession && !invalid) resolveCallback(!!user && linked);
        if (event === "SIGNED_OUT") setSetup(null);
        setState((previous) => {
          if (previous.status === "expired") return previous;
          if (initialSession && previous.status !== "initializing")
            return previous;
          if (!user) return previous.user ? expired : signedOut;
          const old = previous.user;
          if (old?.id === user.id && old.email === user.email) return previous;
          return { status: "authenticated", user };
        });
      });
      unsubscribe = data.subscription.unsubscribe;
    }
    void initialize();
    return () => {
      active = false;
      version.value++;
      unsubscribe();
    };
  }, [configured]);

  const value: AuthContextValue = {
    ...state,
    passwordSetup: setup,
    linkProblem,
    clearLinkProblem: () => setLinkProblem(null),
    clearPasswordSetup: () => setSetup(null),
    async signIn(email, password) {
      if (signingOut.current) return "failed";
      const attempt = ++epoch.current.value;
      const response = await callAuth((auth) =>
        auth.signInWithPassword({ email, password }),
      );
      const error = response?.error;
      if (error?.code === "invalid_credentials") return "invalid_credentials";
      if (error?.code === "email_not_confirmed") return "denied";
      if (error && accessDenied(error)) return "denied";
      const user = organizer(response?.data?.user);
      if (error || !user || attempt !== epoch.current.value) return "failed";
      sessionToken.current = response?.data?.session?.access_token;
      setState({ status: "authenticated", user });
      pendingRevocation.current = undefined;
      setLinkProblem(null);
      setSetup(null);
      return "signed_in";
    },
    async requestPasswordRecovery(email, redirectTo) {
      const response = await callAuth((auth) =>
        auth.resetPasswordForEmail(email, { redirectTo }),
      );
      const error = response?.error;
      if (error?.status === 429) return { status: "rate_limited" };
      if (response && (!error || error.code === "user_not_found"))
        return { status: "sent" };
      return { status: "failed" };
    },
    async verifyLiveSession() {
      const attempt = epoch.current.value;
      const response = await callAuth((auth) => auth.getUser());
      if (!response || attempt !== epoch.current.value) return verifyFailed;
      const { data, error } = response;
      const user = organizer(data.user);
      if (!error && user) return { status: "valid", user };
      if (error && !accessDenied(error)) return verifyFailed;
      setState((previous) => (previous.user ? expired : previous));
      return { status: "expired_or_denied", reason: "Sign in again." };
    },
    async signOut() {
      if (!configured || signingOut.current) return revokeFailed;
      epoch.current.value++;
      signingOut.current = true;
      setState(signedOut);
      setSetup(null);
      setLinkProblem(null);
      const retry = pendingRevocation.current;
      const response = await callAuth((auth) =>
        retry ? auth.admin.signOut(retry) : auth.signOut(),
      );
      const error = response?.error;
      const invalidated =
        error && (error.status === 404 || accessDenied(error));
      const confirmed = error === null || Boolean(retry && invalidated);
      if (confirmed) pendingRevocation.current = undefined;
      else if (!retry) {
        pendingRevocation.current = sessionToken.current;
        await callAuth((auth) => auth.signOut({ scope: "local" }));
      }
      sessionToken.current = undefined;
      signingOut.current = false;
      return confirmed ? { remoteConfirmed: true } : revokeFailed;
    },
    async updatePassword(password) {
      const attempt = epoch.current.value;
      const response = await callAuth((auth) => auth.updateUser({ password }));
      const error = response?.error;
      if (!response || attempt !== epoch.current.value)
        return { status: "failed", reason: "failed" };
      const code: string | undefined = error?.code;
      if (code === "same_password" || code === "weak_password")
        return { status: "failed", reason: code };
      if (error) {
        const reason = accessDenied(error) ? "session_expired" : "failed";
        return { status: "failed", reason };
      }
      const { remoteConfirmed } = await value.signOut();
      return { status: "updated", remoteSignOutConfirmed: remoteConfirmed };
    },
  };
  return <AuthContext value={value}>{children}</AuthContext>;
}
