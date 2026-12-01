import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, configureAuth, setCsrfToken } from "../api/client";
import type { Me, SessionOut, UserOut } from "../api/types";
import { Spinner } from "../components/Common";

interface AuthContextValue {
  user: UserOut | null;
  role: string | null;
  isAdmin: boolean;
  authEnabled: boolean;
  loading: boolean;
  sessionEnded: boolean;
  /** A session refresh failed on the network; the user stays logged in. */
  connectionProblem: boolean;
  login: (username: string, password: string) => Promise<SessionOut>;
  logout: () => Promise<void>;
}
const RETRY_SECONDS = 10;
const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * "development mode: no authentication" is honoured ONLY in a Vite dev
 * build (import.meta.env.DEV is false in `vite build`), and only when the
 * server itself reports authentication=false. Production always requires
 * a session. This flag only changes what the UI shows; the server still
 * enforces access.
 */
export const devBypassAllowed = () => import.meta.env.DEV === true;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [authEnabled, setAuthEnabled] = useState(true);
  const [expires, setExpires] = useState<number | null>(null);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [connectionProblem, setConnectionProblem] = useState(false);
  const hadUser = useRef(false);
  useEffect(() => { hadUser.current = user !== null; }, [user]);
  const clear = useCallback((ended = false) => {
    if (ended && hadUser.current) setSessionEnded(true);
    setUser(null); setExpires(null); setCsrfToken(null);
  }, []);
  useEffect(() => {
    configureAuth((ended) => clear(ended));
    api.me().then((me) => { setUser(me); setLoading(false); })
      .catch(async () => {
        if (devBypassAllowed()) {
          try { setAuthEnabled((await api.config()).authentication !== false); }
          catch { /* keep authentication required */ }
        }
        clear(); setLoading(false);
      });
  }, [clear]);
  useEffect(() => {
    if (!expires || !user) return;
    const timer = window.setTimeout(() => {
      api.refresh().then((session) => {
        if (!session) { clear(true); return; }
        setConnectionProblem(false);
        setUser(session.user); setExpires(session.access_expires_in);
      }).catch(() => {
        // network error / 5xx: keep the session, show it, try again soon
        setConnectionProblem(true); setExpires(RETRY_SECONDS / 0.8);
      });
    }, expires * 1000 * 0.8);
    return () => window.clearTimeout(timer);
  }, [expires, user, clear]);
  const login = useCallback(async (username: string, password: string) => {
    const session = await api.login({ username, password });
    setSessionEnded(false);
    setUser(session.user); setExpires(session.access_expires_in); return session;
  }, []);
  const logout = useCallback(async () => { await api.logout(); clear(); }, [clear]);
  const value = useMemo(() => ({ user, role: user?.role ?? null, isAdmin: user?.role === "admin", authEnabled, loading, sessionEnded, connectionProblem, login, logout }), [user, authEnabled, loading, sessionEnded, connectionProblem, login, logout]);
  if (loading) return <Spinner label="Checking your session ..." />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const auth = useAuth(); const location = useLocation();
  if (auth.loading) return <Spinner label="Checking your session ..." />;
  if (auth.authEnabled && !auth.user) return <Navigate to={`/login?return=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <>{children}</>;
}
export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  return !auth.authEnabled || auth.isAdmin ? <>{children}</> : <Navigate to="/403" replace />;
}
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  return !auth.authEnabled || auth.isAdmin ? <>{children}</> : null;
}
export function currentUserFromMe(me: Me) { return me; }
