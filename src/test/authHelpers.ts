import { vi } from "vitest";

export interface Call { method: string; path: string; csrf: string | null }
export const problem = (status: number, type: string) => new Response(
  JSON.stringify({ type, code: type, title: type, status }),
  { status, headers: { "Content-Type": "application/problem+json" } });
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
export const USER = { user_id: 1, username: "ana", role: "user" };

/** Fake backend: cookies are "valid" or "expired"; refresh renews them. */
export function fakeServer(over: Record<string, () => Response> = {}) {
  const calls: Call[] = [];
  const state = { valid: false, token: "tok" };
  const count = (path: string) => calls.filter((c) => c.path === path).length;
  vi.stubGlobal("fetch", vi.fn(async (input: string, init?: RequestInit) => {
    const path = String(input).replace(/^\/api/, "").split("?")[0];
    const method = init?.method ?? "GET";
    const headers = new Headers(init?.headers);
    calls.push({ method, path, csrf: headers.get("X-CSRF-Token") });
    await Promise.resolve();
    const key = `${method} ${path}`;
    if (over[key]) return over[key]();
    if (key === "POST /auth/refresh") {
      state.valid = true;
      return json({ user: USER, csrf_token: state.token + "2",
        access_expires_in: 900 });
    }
    if (key === "GET /auth/me") {
      return state.valid ? json({ ...USER, csrf_token: state.token })
        : problem(401, "token-expired");
    }
    return state.valid ? json({ ok: true }) : problem(401, "token-expired");
  }));
  return { calls, state, count };
}

/** Shared bus: every channel instance hears the others, not itself. */
export function fakeBrowserApis() {
  const bus = new Set<FakeChannel>();
  class FakeChannel {
    private handlers: ((e: MessageEvent) => void)[] = [];
    constructor() { bus.add(this); }
    addEventListener(_: string, h: (e: MessageEvent) => void) {
      this.handlers.push(h);
    }
    postMessage(data: unknown) {
      bus.forEach((c) => c !== this && c.handlers
        .forEach((h) => h({ data } as MessageEvent)));
    }
  }
  vi.stubGlobal("BroadcastChannel", FakeChannel);
  let tail: Promise<unknown> = Promise.resolve();
  Object.defineProperty(navigator, "locks", { configurable: true, value: {
    request: <T>(_: string, cb: () => Promise<T>) => {
      const run = tail.then(cb, cb); tail = run.catch(() => undefined);
      return run;
    },
  } });
}

/** A fresh copy of the client module = one browser tab. */
export async function newTab() {
  vi.resetModules();
  return import("../api/client");
}
