import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthProvider";

export function LoginPage() {
  const { login } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const returnPath = new URLSearchParams(location.search).get("return") || "/";
  const [username, setUsername] = useState(""); const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false); const [error, setError] = useState<unknown>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setPending(true); setError(null);
    try { await login(username, password); navigate(returnPath, { replace: true }); }
    catch (value) { setError(value); } finally { setPending(false); }
  };
  const problem = error instanceof ApiError ? error.problem : null;
  const message = problem?.code === "account-locked" || problem?.code === "locked" ? "This account is locked. Contact an administrator." : problem ? "Wrong username or password." : null;
  return <div className="auth-layout"><section className="auth-card"><div className="auth-mark" aria-hidden="true">EBA</div><h1>Sign in</h1><p className="muted">Use your loading module account.</p>{message && <div className="error" role="alert">{message}</div>}<form onSubmit={submit}><label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required /></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label><button className="primary" disabled={pending}>{pending ? "Signing in ..." : "Sign in"}</button></form></section></div>;
}
export function ForbiddenPage() { return <section><h1>Not allowed</h1><p>You do not have permission to access this page.</p><Link to="/">Return home</Link></section>; }
