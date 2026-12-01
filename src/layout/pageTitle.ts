import { navItems } from "./navItems";

const EXTRA: [string, string][] = [
  ["/bnm/", "Moldovan bank"], ["/banks/", "Bank panel"],
  ["/models/", "Model"], ["/experiments/", "Experiment"],
  ["/alerts/", "Alert"], ["/imports/", "Import"],
  ["/indicators/", "Raw indicator series"], ["/login", "Sign in"],
];
const SUFFIX = "EBA Analyst";

/** Document title of a route: the sidebar label, or a known detail page. */
export function pageTitle(pathname: string): string {
  const exact = navItems.find((i) => i.path === pathname);
  if (exact) return `${exact.label} · ${SUFFIX}`;
  const extra = EXTRA.find(([prefix]) => pathname.startsWith(prefix));
  return extra ? `${extra[1]} · ${SUFFIX}` : SUFFIX;
}
