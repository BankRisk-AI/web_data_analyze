/**
 * The login `return` query is user-controllable: only an in-app path
 * (one leading slash, no scheme, no `//host`, no backslash) is followed.
 */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.includes("\\")) return "/";
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(value)) return "/";
  return value;
}
