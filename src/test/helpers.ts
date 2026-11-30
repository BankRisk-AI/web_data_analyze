import { vi } from "vitest";
import type { ImportDetail } from "../api/types";

type Handler = (url: URL, init?: RequestInit) => unknown;
export function mockFetch(routes: Record<string, Handler>) {
  const calls: { key: string; init?: RequestInit }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost"); const key = `${init?.method ?? "GET"} ${url.pathname.replace(/^\/api/, "")}`; calls.push({ key, init });
    const h = routes[key]; if (!h) return new Response(JSON.stringify({ title: "Not found", status: 404 }), { status: 404 });
    const out = h(url, init) as { status?: number; body?: unknown };
    if (out && typeof out === "object" && "status" in out && "body" in out) return new Response(JSON.stringify(out.body), { status: out.status });
    return new Response(JSON.stringify(out), { status: 200 });
  }));
  return { calls };
}

/** A fake XMLHttpRequest that reports progress and then answers with the given status and body. */
export function fakeUpload(status: number, body: unknown) {
  class FakeXHR {
    static sent: { method: string; url: string; form: FormData }[] = [];
    upload: { onprogress?: (e: { lengthComputable: boolean; loaded: number; total: number }) => void } = {};
    onload: () => void = () => undefined; onerror: () => void = () => undefined; status = 0; responseText = ""; private m = ""; private u = "";
    open(method: string, url: string) { this.m = method; this.u = url; }
    setRequestHeader() { /* CSRF header: not asserted here */ }
    send(form: FormData) { FakeXHR.sent.push({ method: this.m, url: this.u, form }); setTimeout(() => { this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 }); this.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 }); setTimeout(() => { this.status = status; this.responseText = JSON.stringify(body); this.onload(); }, 20); }, 5); }
  }
  vi.stubGlobal("XMLHttpRequest", FakeXHR); return FakeXHR;
}

export const sampleReport = (over: Partial<ImportDetail> = {}): ImportDetail => ({
  import_id: 5, status: "uploaded", seconds: 5.9, edition_label: "2020", created_at: "2026-11-01T21:42:54", created_by: null, has_staging: true, error: null,
  files: [
    { name: "tr_cre_2.csv", size_bytes: 64774616, sha256: "b".repeat(64), file_type: "tr_cre", recognised: true, encoding: "cp1252", rows: 396232, aggregate_rows: 3954, columns: [], staging_table: "staging.f6", file_id: 6,
      pairs: [{ year: 2020, quarter: 1, banks: 131, rows: 182195 }, { year: 2020, quarter: 2, banks: 135, rows: 210083 }], warnings: [] },
    { name: "SDD_2.xlsx", size_bytes: 33607, sha256: "c".repeat(64), file_type: "SDD", recognised: true, encoding: "xlsx", pairs: [], warnings: [] },
    { name: "notes.csv", size_bytes: 10, sha256: "d".repeat(64), file_type: "unrecognised", recognised: false, encoding: "utf-8", reason: "the name does not start with tr_oth, tr_cre, tr_mrk, tr_sov, SDD or TR_Metadata", pairs: [], warnings: [] },
  ], ...over,
});
