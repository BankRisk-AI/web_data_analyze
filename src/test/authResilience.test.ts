import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fakeBrowserApis, fakeServer, json, newTab, problem, USER,
} from "./authHelpers";

beforeEach(() => { fakeBrowserApis(); });
afterEach(() => { vi.unstubAllGlobals(); });

const fastBackoff = async () => {
  const session = await import("../api/session");
  session.refreshBackoff.delays = [0, 0];
};
const session = { user: USER, csrf_token: "t2", access_expires_in: 900 };

describe("refresh failures that are not a 401", () => {
  it("a network error keeps the session and reports a problem", async () => {
    const s = fakeServer({ "POST /auth/refresh": () => {
      throw new TypeError("offline");
    } });
    const { api, configureAuth } = await newTab();
    await fastBackoff();
    const lost = vi.fn(); configureAuth(lost);
    await expect(api.imports()).rejects.toMatchObject(
      { problem: { code: "connection-problem", status: 0 } });
    expect(s.count("/auth/refresh")).toBe(3);
    expect(lost).not.toHaveBeenCalled();
  });

  it("a 5xx is retried and a later success continues", async () => {
    let n = 0;
    const s = fakeServer({ "POST /auth/refresh": () => {
      n += 1;
      if (n === 1) return problem(503, "unavailable");
      s.state.valid = true; return json(session);
    } });
    const { api, configureAuth } = await newTab();
    await fastBackoff();
    const lost = vi.fn(); configureAuth(lost);
    await expect(api.imports()).resolves.toEqual({ ok: true });
    expect(s.count("/auth/refresh")).toBe(2);
    expect(lost).not.toHaveBeenCalled();
  });

  it("only a 401 from refresh ends the session", async () => {
    fakeServer({ "POST /auth/refresh": () => problem(401, "token-expired") });
    const { api, configureAuth } = await newTab();
    await fastBackoff();
    const lost = vi.fn(); configureAuth(lost);
    await expect(api.imports()).rejects.toBeTruthy();
    expect(lost).toHaveBeenCalledWith(true);
  });
});

/** XHR that answers from a queue, remembering the CSRF header it sent. */
function queueXhr(answers: [number, unknown][]) {
  const sent: (string | null)[] = [];
  class FakeXHR {
    upload: Record<string, unknown> = {};
    onload: () => void = () => undefined; onerror: () => void = () => undefined;
    status = 0; responseText = ""; private csrf: string | null = null;
    open() { /* not needed */ }
    setRequestHeader(_: string, v: string) { this.csrf = v; }
    send() {
      sent.push(this.csrf);
      const [status, body] = answers.shift() ?? [500, {}];
      setTimeout(() => {
        this.status = status; this.responseText = JSON.stringify(body);
        this.onload();
      }, 0);
    }
  }
  vi.stubGlobal("XMLHttpRequest", FakeXHR);
  return sent;
}
const file = new File(["x"], "tr_cre_1.csv");
const detail = { import_id: 1 };

describe("upload session handling", () => {
  it("401 token-expired -> refresh -> retry once", async () => {
    const sent = queueXhr([[401, { type: "token-expired", status: 401 }],
      [200, detail]]);
    const s = fakeServer({ "POST /auth/refresh": () => {
      s.state.valid = true; return json(session);
    } });
    const { api } = await newTab();
    await expect(api.upload([file], "", () => undefined))
      .resolves.toEqual(detail);
    expect(s.count("/auth/refresh")).toBe(1);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toBe("t2");
  });

  it("403 csrf-failed -> /auth/me -> retry once", async () => {
    const sent = queueXhr([[403, { type: "csrf-failed", status: 403 }],
      [200, detail]]);
    const s = fakeServer();
    s.state.valid = true;
    const { api } = await newTab();
    await expect(api.upload([file], "", () => undefined))
      .resolves.toEqual(detail);
    expect(s.count("/auth/me")).toBe(1);
    expect(sent).toHaveLength(2);
  });

  it("a revoked session ends it and does not retry", async () => {
    const sent = queueXhr([[401, { type: "token-revoked", status: 401 }]]);
    fakeServer();
    const { api, configureAuth } = await newTab();
    const lost = vi.fn(); configureAuth(lost);
    await expect(api.upload([file], "", () => undefined))
      .rejects.toMatchObject({ problem: { status: 401 } });
    expect(lost).toHaveBeenCalledWith(true);
    expect(sent).toHaveLength(1);
  });

  it("does not retry more than once", async () => {
    const sent = queueXhr([[403, { type: "csrf-failed", status: 403 }],
      [403, { type: "csrf-failed", status: 403 }]]);
    fakeServer().state.valid = true;
    const { api } = await newTab();
    await expect(api.upload([file], "", () => undefined)).rejects.toBeTruthy();
    expect(sent).toHaveLength(2);
  });
});
