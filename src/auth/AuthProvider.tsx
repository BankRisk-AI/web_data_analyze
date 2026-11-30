import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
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
  login: (username: string, password: string) => Promise<SessionOut>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [authEnabled, setAuthEnabled] = useState(true);
  const [expires, setExpires] = useState<number | null>(null);
  const clear = useCallback(() => { setUser(null); setExpires(null); setCsrfToken(null); }, []);
  useEffect(() => {
    configureAuth(clear);
    api.config().then((config) => {
      setAuthEnabled(config.authentication);
      if (!config.authentication) { setLoading(false); return; }
      return api.me().then((me) => { setUser(me); setLoading(false); }).catch(() => { clear(); setLoading(false); });
    }).catch(() => { clear(); setLoading(false); });
  }, [clear]);
  useEffect(() => {
    if (!expires || !user) return;
    const timer = window.setTimeout(() => { api.refresh().then((session) => { if (session) { setUser(session.user); setExpires(session.access_expires_in); } }).catch(clear); }, expires * 1000 * 0.8);
    return () => window.clearTimeout(timer);
  }, [expires, user, clear]);
  const login = useCallback(async (username: string, password: string) => {
    const session = await api.login({ username, password });
    setUser(session.user); setExpires(session.access_expires_in); return session;
  }, []);
  const logout = useCallback(async () => { await api.logout(); clear(); }, [clear]);
  const value = useMemo(() => ({ user, role: user?.role ?? null, isAdmin: user?.role === "admin", authEnabled, loading, login, logout }), [user, authEnabled, loading, login, logout]);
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
