import type { Problem } from "./types";

/** Raised for every non-2xx answer; carries the RFC 9457 problem details sent by the server. */
export class ApiError extends Error {
  constructor(public problem: Problem) { super(problem.title); this.name = "ApiError"; }
}

export const networkProblem: Problem = {
  title: "Server unavailable", status: 0, code: "network-error",
  detail: "The server could not be reached.",
};
export const connectionProblem: Problem = {
  title: "Connection problem", status: 0, code: "connection-problem",
  detail: "The connection to the server was lost. Retrying.",
};
/** The contract carries the slug in `type`; older answers use `code`. */
export const problemCode = (p: Problem) => p.code ?? p.type;

const MESSAGES: Record<string, string> = {
  "bnm-unavailable":
    "Moldovan bank data is not available on this server right now.",
  "bnm-no-data": "The BNM run has no data for this quarter.",
  "token-revoked": "Your session ended. Please sign in again.",
  "token-invalid": "Your session ended. Please sign in again.",
  forbidden: "You are not allowed to do this.",
  "csrf-failed": "The request was refused. Reload the page and try again.",
};
/** A short user-facing message for a known code, else the server text. */
export function userMessage(p: Problem): string {
  const known = MESSAGES[problemCode(p) ?? ""];
  return known ?? p.detail ?? p.title;
}
