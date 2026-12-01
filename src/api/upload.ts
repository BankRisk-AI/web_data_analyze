import type { ImportDetail, Me, Problem } from "./types";
import { ApiError, connectionProblem, problemCode } from "./errors";
import {
  csrfValue, refreshSession, sessionLost, setCsrfToken,
} from "./session";

const DEAD = ["token-revoked", "token-invalid", "unauthorized"];
type Progress = (loaded: number, total: number) => void;
interface Answer { status: number; body: unknown }

/** One XHR upload (fetch cannot report upload progress). */
function sendOnce(files: File[], edition: string, onProgress: Progress) {
  return new Promise<Answer>((resolve, reject) => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    if (edition.trim()) form.append("edition", edition.trim());
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/imports");
    xhr.withCredentials = true;
    const token = csrfValue();
    if (token) xhr.setRequestHeader("X-CSRF-Token", token);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded, e.total);
    };
    xhr.onerror = () => reject(new ApiError({
      title: "Cannot reach the server", status: 0,
      detail: "Check the connection and try again.",
    }));
    xhr.onload = () => {
      let body: unknown = null;
      try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      resolve({ status: xhr.status, body });
    };
    xhr.send(form);
  });
}

/** GET /auth/me re-reads the CSRF token (csrf-failed handling). */
async function reloadCsrf(): Promise<void> {
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (res.ok) {
      const me = await res.json() as Me;
      if (me.csrf_token) setCsrfToken(me.csrf_token);
    }
  } catch { /* the retry will report the failure */ }
}

const asProblem = (a: Answer): Problem => {
  const j = (a.body ?? {}) as Partial<Problem>;
  return { type: j.type, code: j.code, title: j.title ?? "Request failed",
    status: j.status ?? a.status, detail: j.detail };
};

/**
 * Same session handling as `request()`: 401 token-expired -> refresh and
 * retry once; 403 csrf-failed -> reload the token and retry once; a dead
 * session ends it.
 */
export async function uploadFiles(
  files: File[], edition: string, onProgress: Progress,
): Promise<ImportDetail> {
  let answer = await sendOnce(files, edition, onProgress);
  const done = { refresh: false, csrf: false };
  while (answer.status >= 400) {
    const code = problemCode(asProblem(answer)) ?? "";
    if (answer.status === 401 && code === "token-expired"
      && !done.refresh) {
      done.refresh = true;
      let renewed;
      try { renewed = await refreshSession(); }
      catch { throw new ApiError(connectionProblem); }
      if (!renewed) break;
    } else if (answer.status === 403 && code === "csrf-failed"
      && !done.csrf) {
      done.csrf = true;
      await reloadCsrf();
    } else break;
    answer = await sendOnce(files, edition, onProgress);
  }
  if (answer.status >= 200 && answer.status < 300) {
    return answer.body as ImportDetail;
  }
  const problem = asProblem(answer);
  if (answer.status === 401 && problem.type !== "invalid-credentials") {
    sessionLost(DEAD.includes(problemCode(problem) ?? "")
      || problemCode(problem) === "token-expired");
  }
  throw new ApiError(problem);
}
