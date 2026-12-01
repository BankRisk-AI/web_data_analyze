/**
 * The AbortSignal of the data hook that is calling the API right now.
 * `request()` reads it synchronously when the call starts, so API methods
 * need no extra parameter and an aborted fetch stops for real.
 */
let ambient: AbortSignal | null = null;
export function withSignal<T>(signal: AbortSignal, fn: () => T): T {
  const previous = ambient;
  ambient = signal;
  try { return fn(); } finally { ambient = previous; }
}
export const currentSignal = () => ambient ?? undefined;
