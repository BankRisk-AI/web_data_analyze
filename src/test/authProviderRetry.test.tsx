import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "../auth/AuthProvider";
import { refreshBackoff } from "../api/session";
import {
  fakeBrowserApis, fakeServer, json, problem, USER,
} from "./authHelpers";

function Probe() {
  const a = useAuth();
  return (<div>
    <button onClick={() => void a.login("ana", "x")}>go</button>
    <output>{a.user ? "in" : "out"}|{a.connectionProblem ? "conn" : "ok"}
      |{a.sessionEnded ? "ended" : "live"}</output>
  </div>);
}
beforeEach(() => { fakeBrowserApis(); refreshBackoff.delays = [0]; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("AuthProvider refresh timer", () => {
  it("keeps the user in on a network error and recovers", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let refreshes = 0;
    fakeServer({
      "GET /auth/me": () => problem(401, "unauthorized"),
      "GET /config": () => problem(401, "unauthorized"),
      "POST /auth/login": () => json({ user: USER, csrf_token: "t",
        access_expires_in: 10 }),
      "POST /auth/refresh": () => {
        refreshes += 1;
        if (refreshes <= 2) throw new TypeError("offline");
        return json({ user: USER, csrf_token: "t2", access_expires_in: 10 });
      },
    });
    render(<MemoryRouter><AuthProvider><Probe /></AuthProvider></MemoryRouter>);
    const go = await screen.findByText("go");
    await act(async () => { go.click(); });
    expect(await screen.findByText("in|ok|live")).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(8100); });
    expect(await screen.findByText("in|conn|live")).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(10100); });
    expect(await screen.findByText("in|ok|live")).toBeInTheDocument();
  });

  it("a 401 from refresh ends the session", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fakeServer({
      "GET /auth/me": () => problem(401, "unauthorized"),
      "GET /config": () => problem(401, "unauthorized"),
      "POST /auth/login": () => json({ user: USER, csrf_token: "t",
        access_expires_in: 10 }),
      "POST /auth/refresh": () => problem(401, "token-revoked"),
    });
    render(<MemoryRouter><AuthProvider><Probe /></AuthProvider></MemoryRouter>);
    const go = await screen.findByText("go");
    await act(async () => { go.click(); });
    await screen.findByText("in|ok|live");
    await act(async () => { await vi.advanceTimersByTimeAsync(8100); });
    expect(await screen.findByText("out|ok|ended")).toBeInTheDocument();
  });
});
