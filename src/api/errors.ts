import type { Problem } from "./types";

export const networkProblem: Problem = {
  title: "Server unavailable", status: 0, code: "network-error",
  detail: "The server could not be reached.",
};
/** The contract carries the slug in `type`; older answers use `code`. */
export const problemCode = (p: Problem) => p.code ?? p.type;

const MESSAGES: Record<string, string> = {
  "bnm-unavailable":
    "Moldovan bank data is not available on this server right now.",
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
