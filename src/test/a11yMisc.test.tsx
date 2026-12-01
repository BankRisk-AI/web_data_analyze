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
  const bad = [
    "https://evil.com", "http://evil.com/x", "//evil.com", "///evil.com",
    "/\\evil.com", "\\\\evil.com", "\\/evil.com", "/\\/evil.com",
    "%2F%2Fevil.com", "/%2F%2Fevil.com", "/%2fevil.com/%2f",
    "/%5Cevil.com", "/%5cevil.com", "%5C%5Cevil.com",
    "/%252F%252Fevil.com", "/%255Cevil.com", "/%25255Cevil.com",
    "javascript:alert(1)", "/javascript:alert(1)", "data:text/html,x",
    "/\t/evil.com", "/%09/evil.com", "/%0d%0a/evil.com", "/\n/evil.com",
    " //evil.com", "evil.com", "/%E0%A4%A", "",
  ];
  it.each(bad)("rejects %j", (input) => {
    expect(safeReturnPath(input)).toBe("/");
  });
  it("rejects null and undefined", () => {
    expect(safeReturnPath(null)).toBe("/");
    expect(safeReturnPath(undefined)).toBe("/");
  });
  it.each(["/banks", "/banks?x=1&y=2", "/bnm/abc#top",
    "/imports?name=a%20b", "/models/7"])("keeps %s", (input) => {
    expect(safeReturnPath(input)).toBe(input);
  });
});
