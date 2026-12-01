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

/** Refresh could not be completed (network error or 5xx): not logged out. */
export class ConnectionProblem extends Error {
  constructor() {
    super("connection problem"); this.name = "ConnectionProblem";
  }
}
/** Waits between refresh attempts (ms); tests shorten it. */
export const refreshBackoff = { delays: [500, 1500, 4000] };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One attempt: the response, or null on a network error. */
async function refreshOnce(): Promise<Response | null> {
  const headers: Record<string, string> = {};
  const token = csrfValue();
  if (token) headers["X-CSRF-Token"] = token;
  try {
    return await fetch("/api/auth/refresh",
      { method: "POST", headers, credentials: "include" });
  } catch { return null; }
}

/**
 * null = the server said 401: the session is over. A network error or any
 * other failure is retried with backoff, then ConnectionProblem is thrown
 * (the session is kept).
 */
async function performRefresh(): Promise<SessionOut | null> {
  let res: Response | null = null;
  for (let i = 0; ; i++) {
    res = await refreshOnce();
    if (res?.status === 401) return null;
    if (res?.ok) break;
    if (i >= refreshBackoff.delays.length) throw new ConnectionProblem();
    await sleep(refreshBackoff.delays[i]);
  }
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
  let res: Response;
  try { res = await fetch("/api/auth/me", { credentials: "include" }); }
  catch { return null; }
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
