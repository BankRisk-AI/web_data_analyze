import type { Me, SessionOut } from "./types";

const LOCK_NAME = "eba-refresh";
/** access_expires_in of the contract, used when a peer tab refreshed. */
const DEFAULT_EXPIRES = 900;

interface LockManager {
  request: <T>(name: string, cb: () => Promise<T>) => Promise<T>;
}
let csrfToken: string | null = null;
let lastRefreshAt = 0;
let lastExpires = DEFAULT_EXPIRES;
let authLost: ((ended: boolean) => void) | null = null;
let inFlight: Promise<SessionOut | null> | null = null;
const channel = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("eba-auth") : null;

channel?.addEventListener("message", (event: MessageEvent) => {
  const data = event.data;
  if (data?.type === "csrf" && typeof data.token === "string") {
    csrfToken = data.token;
    lastRefreshAt = Date.now();
    if (typeof data.expires === "number") lastExpires = data.expires;
  }
  if (data?.type === "logout") { csrfToken = null; authLost?.(false); }
});

/** The eba_csrf cookie is readable by design (see ui_auth_contract). */
function cookieCsrf(): string | null {
  if (typeof document === "undefined") return null;
  const hit = document.cookie.split("; ")
    .find((part) => part.startsWith("eba_csrf="));
  return hit ? decodeURIComponent(hit.slice("eba_csrf=".length)) : null;
}
export const csrfValue = () => csrfToken ?? cookieCsrf();
export const setCsrfToken = (token: string | null) => { csrfToken = token; };
export const configureAuth = (cb: (ended: boolean) => void) => {
  authLost = cb;
};
/** `ended`: a session that existed is over (shown as "session ended"). */
export const sessionLost = (ended: boolean) => {
  csrfToken = null; authLost?.(ended);
};
export function broadcastLogout() {
  channel?.postMessage({ type: "logout", at: Date.now() });
}

async function performRefresh(): Promise<SessionOut | null> {
  const headers: Record<string, string> = {};
  const token = csrfValue();
  if (token) headers["X-CSRF-Token"] = token;
  const res = await fetch("/api/auth/refresh",
    { method: "POST", headers, credentials: "include" });
  if (!res.ok) return null;
  const session = await res.json() as SessionOut;
  csrfToken = session.csrf_token;
  lastRefreshAt = Date.now();
  lastExpires = session.access_expires_in;
  channel?.postMessage({
    type: "csrf", token: csrfToken, expires: lastExpires, at: lastRefreshAt,
  });
  return session;
}

/** True when /me answers 200: another tab already renewed the cookies. */
async function peerRefreshed(): Promise<SessionOut | null> {
  const res = await fetch("/api/auth/me", { credentials: "include" });
  if (!res.ok) return null;
  const { csrf_token, ...user } = await res.json() as Me;
  if (csrf_token) csrfToken = csrf_token;
  return { user, csrf_token: csrfToken ?? "", access_expires_in: lastExpires };
}

async function coordinated(): Promise<SessionOut | null> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  if (!locks?.request) return performRefresh();
  return locks.request(LOCK_NAME, async () =>
    (await peerRefreshed()) ?? performRefresh());
}

/** Single-flight per tab (promise) and across tabs (Web Locks). */
export function refreshSession(): Promise<SessionOut | null> {
  if (!inFlight) inFlight = coordinated().finally(() => { inFlight = null; });
  return inFlight;
}
