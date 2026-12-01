const FALLBACK = "/";

/** Decode up to 3 times (double encoding); null if it is malformed. */
function decodeAll(value: string): string[] | null {
  const forms = [value];
  let current = value;
  for (let i = 0; i < 3; i++) {
    let next: string;
    try { next = decodeURIComponent(current); } catch { return null; }
    if (next === current) break;
    forms.push(next); current = next;
  }
  return forms;
}

/** One form is an in-app path: single leading slash, nothing host-like. */
function isInAppPath(form: string): boolean {
  if (!form.startsWith("/")) return false;
  if (form.startsWith("//")) return false;
  // backslashes become slashes in browsers; control chars (tab, CR, LF)
  // are stripped by URL parsers, which can turn "/<tab>/host" into "//host"
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(form)) return false;
  return !/^\/+[a-z][a-z0-9+.-]*:/i.test(form);

}

/**
 * The login `return` query is user-controllable: only an in-app path is
 * followed. Rejected: absolute URLs, `//host`, any backslash form
 * (`/\host`, `\\host`), control characters, `javascript:`-style schemes,
 * and the same things percent-encoded once or more (`%2F%2F`, `%5C`).
 */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value) return FALLBACK;
  const forms = decodeAll(value);
  if (!forms) return FALLBACK;
  return forms.every(isInAppPath) ? value : FALLBACK;
}
