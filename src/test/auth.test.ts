import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fakeBrowserApis, fakeServer, json, newTab, problem, USER,
} from "./authHelpers";

beforeEach(() => { fakeBrowserApis(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe("CSRF header", () => {
  it("is sent on POST, PATCH, DELETE and not on GET", async () => {
    const s = fakeServer({ "POST /auth/login": () => json({
      user: USER, csrf_token: "tok", access_expires_in: 900 }) });
    const { api } = await newTab();
    await api.login({ username: "ana", password: "x" });
    s.state.valid = true;
    await api.adminUsers();
    await api.createUser({ username: "bo", password: "p", role: "user" });
    await api.updateUser(2, { is_active: false });
    await api.deleteMlModel(3, "m");
    const by = (m: string) => s.calls.filter((c) => c.method === m);
    expect(by("GET").every((c) => c.csrf === null)).toBe(true);
    for (const m of ["POST", "PATCH", "DELETE"]) {
      const last = by(m).at(-1)!;
      expect(last.csrf).toBe("tok");
    }
  });
});

describe("refresh on 401 token-expired", () => {
  it("refreshes once with the CSRF header and retries once", async () => {
    const s = fakeServer();
    const { api, setCsrfToken } = await newTab();
    setCsrfToken("tok");
    await expect(api.imports()).resolves.toEqual({ ok: true });
    expect(s.count("/auth/refresh")).toBe(1);
    expect(s.count("/imports")).toBe(2);
    const refresh = s.calls.find((c) => c.path === "/auth/refresh")!;
    expect(refresh.csrf).toBe("tok");
  });

  it("two concurrent 401s share one refresh", async () => {
    const s = fakeServer();
    const { api, setCsrfToken } = await newTab();
    setCsrfToken("tok");
    await Promise.all([api.imports(), api.config()]);
    expect(s.count("/auth/refresh")).toBe(1);
    expect(s.count("/imports") + s.count("/config")).toBe(4);
  });

  it("does not refresh again when the retry is also 401", async () => {
    const s = fakeServer({ "GET /imports": () =>
      problem(401, "token-expired") });
    const { api } = await newTab();
    await expect(api.imports()).rejects.toMatchObject(
      { problem: { status: 401 } });
    expect(s.count("/auth/refresh")).toBe(1);
    expect(s.count("/imports")).toBe(2);
  });

  it("a cold start /me with an expired access token refreshes", async () => {
    const s = fakeServer();
    const { api } = await newTab();
    await expect(api.me()).resolves.toMatchObject({ username: "ana" });
    expect(s.count("/auth/refresh")).toBe(1);
  });

  it("two tabs refresh exactly once across tabs", async () => {
    const s = fakeServer();
    const a = await newTab(); a.setCsrfToken("tok");
    const b = await newTab(); b.setCsrfToken("tok");
    await Promise.all([a.api.imports(), b.api.config()]);
    expect(s.count("/auth/refresh")).toBe(1);
    expect(s.count("/auth/me")).toBeGreaterThan(0);
  });

  it("a failed refresh ends the session", async () => {
    fakeServer({ "POST /auth/refresh": () => problem(401, "token-revoked") });
    const { api, configureAuth } = await newTab();
    const lost = vi.fn(); configureAuth(lost);
    await expect(api.imports()).rejects.toMatchObject(
      { problem: { code: "token-expired" } });
    expect(lost).toHaveBeenCalledWith(true);
  });

  it("token-revoked clears state without a retry", async () => {
    const s = fakeServer({ "GET /imports": () =>
      problem(401, "token-revoked") });
    const { api, configureAuth } = await newTab();
    const lost = vi.fn(); configureAuth(lost);
    await expect(api.imports()).rejects.toBeTruthy();
    expect(s.count("/auth/refresh")).toBe(0);
    expect(lost).toHaveBeenCalledWith(true);
  });
});

describe("403 csrf-failed", () => {
  const server = (always: boolean) => {
    let first = true;
    const s = fakeServer({
      "POST /imports/1/load": () => {
        if (always || first) {
          first = false; return problem(403, "csrf-failed");
        }
        return json({ queued: true });
      },
      "GET /auth/me": () => json({ ...USER, csrf_token: "fresh" }),
    });
    return s;
  };
  it("fetches /me once and retries once with the new token", async () => {
    const s = server(false);
    const { api, setCsrfToken } = await newTab(); setCsrfToken("old");
    await api.queueLoad(1);
    const posts = s.calls.filter((c) => c.path === "/imports/1/load");
    expect(posts.map((c) => c.csrf)).toEqual(["old", "fresh"]);
    expect(s.count("/auth/me")).toBe(1);
  });
  it("a second csrf-failed is shown as an error", async () => {
    const s = server(true);
    const { api } = await newTab();
    await expect(api.queueLoad(1)).rejects.toMatchObject(
      { problem: { code: "csrf-failed" } });
    expect(s.count("/imports/1/load")).toBe(2);
    expect(s.count("/auth/me")).toBe(1);
  });
});

describe("logout broadcast", () => {
  it("logout in one tab clears the other", async () => {
    fakeServer({ "POST /auth/logout": () => json({ status: "logged_out" }) });
    const a = await newTab(); a.setCsrfToken("tok");
    const b = await newTab();
    const lostB = vi.fn(); b.configureAuth(lostB);
    await a.api.logout();
    expect(lostB).toHaveBeenCalledWith(false);
  });
});

describe("network failure", () => {
  it("becomes an ApiError with status 0", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("x"); }));
    const { api } = await newTab();
    await expect(api.health()).rejects.toMatchObject(
      { problem: { status: 0 } });
  });
});
