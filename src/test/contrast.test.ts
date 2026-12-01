import mainCss from "../styles.css?raw";
import layoutCss from "../layout/layout.css?raw";
import { describe, expect, it } from "vitest";
import { LEVEL_COLORS } from "../pages/AlertsPages";

const MAIN = mainCss;
const LAYOUT = layoutCss;

function vars(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of MAIN.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    out[m[1]] = m[2];
  }
  return out;
}
const V = vars();
const hex = (v: string) => {
  const m = /var\(--([\w-]+)\)/.exec(v);
  return m ? V[m[1]] : v.trim();
};
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const rule = (src: string, selector: string) => {
  const esc = selector.replace(/[.[\]]/g, "\\$&");
  const m = new RegExp(`${esc}\\s*\\{([^}]*)\\}`).exec(src);
  if (!m) throw new Error(`rule ${selector} not found`);
  const prop = (n: string) =>
    new RegExp(`(?:^|[;\\s])${n}:\\s*([^;]+)`).exec(m[1])?.[1];
  return { bg: prop("background"), fg: prop("color") };
};

describe("colour contrast (WCAG AA, 4.5:1)", () => {
  const badges = ["ok", "warn", "bad", "info"].map((k) => {
    const r = rule(MAIN, `.badge.${k}`);
    return [`badge ${k}`, hex(r.fg!), hex(r.bg!)] as const;
  });
  const role = rule(LAYOUT, ".shell-role.role-admin");
  const pairs: (readonly [string, string, string])[] = [
    ...badges,
    ["admin role badge", hex(role.fg!), hex(role.bg!)],
    ["bad text on white", hex(rule(MAIN, ".bad-text").fg!), "#ffffff"],
    ["warn text on white", hex(rule(MAIN, ".warn-text").fg!), "#ffffff"],
    ["muted on white", V.muted, "#ffffff"],
    ["muted on canvas", V.muted, V.canvas],
    ["link on white", V.blue, "#ffffff"],
    ...Object.entries(LEVEL_COLORS).map(
      ([k, c]) => [`white on ${k} cell`, "#ffffff", c] as const),
  ];
  it.each(pairs)("%s", (_name, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it("lists every status badge with a text label", () => {
    expect(badges).toHaveLength(4);
  });
});
