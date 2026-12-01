import { describe, expect, it } from "vitest";
import { pageTitle } from "../layout/pageTitle";
import { safeReturnPath } from "../lib/returnPath";

describe("page titles", () => {
  it("names menu pages and detail pages", () => {
    expect(pageTitle("/bnm")).toBe("Moldova (BNM) · EBA Analyst");
    expect(pageTitle("/bnm/abc")).toBe("Moldovan bank · EBA Analyst");
    expect(pageTitle("/banks/4")).toBe("Bank panel · EBA Analyst");
    expect(pageTitle("/nowhere")).toBe("EBA Analyst");
  });
});

describe("login return path", () => {
  it.each([["/banks?x=1", "/banks?x=1"], ["//evil.com", "/"],
    ["https://evil.com", "/"], ["/\\evil.com", "/"], ["javascript:1", "/"],
    ["/javascript:alert(1)", "/"], [null, "/"], ["", "/"]])(
    "%s -> %s", (input, out) => {
      expect(safeReturnPath(input as string | null)).toBe(out);
    });
});
