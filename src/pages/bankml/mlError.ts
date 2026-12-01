import { ApiError } from "../../api/client";
import { userMessage } from "../../api/errors";

/** User-facing text for a failed ML call, by status and Problem code. */
export function mlErrorText(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return (error as Error)?.message ?? "Unexpected error.";
  }
  if (error.problem.status === 404) return "No ML scores exist for this bank.";
  return userMessage(error.problem);
}
