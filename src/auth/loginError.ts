import { ApiError } from "../api/client";
import { problemCode } from "../api/errors";

export type LoginErrorKind =
  "credentials" | "locked" | "unavailable" | "other";

const LOCK_CODES = ["account-locked", "locked", "too-many-attempts"];

export function loginErrorKind(error: unknown): LoginErrorKind {
  if (!(error instanceof ApiError)) return "unavailable";
  const { status } = error.problem;
  const code = problemCode(error.problem) ?? "";
  if (LOCK_CODES.includes(code) || status === 423 || status === 429) {
    return "locked";
  }
  if (status === 0 || status >= 500) return "unavailable";
  if (status === 401) return "credentials";
  return "other";
}

const TEXT: Record<LoginErrorKind, string> = {
  credentials: "Wrong username or password.",
  locked: "This account is locked. Contact an administrator.",
  unavailable: "Server unavailable. Please try again later.",
  other: "Sign-in failed. Check the details and try again.",
};
export const loginErrorMessage = (error: unknown) =>
  TEXT[loginErrorKind(error)];
