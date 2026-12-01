import type {
  AppConfig, DatasetSummary, DroppedStaging, Health, HistogramResponse, ImportDetail, ImportSummary, ItemPage,
  JobInfo, LoadQueued, Meta, NullAnalysis, PreviewPage, ProcessingConfig, ProfileResponse, Problem, PublicPeriod, PublicPreview, ScatterResponse,
  PublicAggregate, PublicDataset, PublicHistogram, PublicProfile, PublicScatter,
  ValidationQueued, ValidationState, ReportType, ReportYear, ReportQuarter, BankList, PanelSeries, PanelFeatures,
  CrossSection, IndicatorSeries, AlertProfile, AlertSummaryResponse, AlertListResponse, AlertDetail, BankAlerts,
  MlOptions, MlPage, MlDataset, MlExperiment, MlModel, MlPrediction, AuditRow, LoginRequest, ManagedUser,
  Me, NewUser, PasswordReset, SessionOut, UserChange,
} from "./types";

import type {
  BnmBanks, BnmPeriods, BnmQuarter, BnmSeries, BnmStatus,
} from "./bnm";
import type { MlBankHistory, MlBankScores } from "./mlScores";
import { broadcastLogout, configureAuth, csrfValue, refreshSession, sessionLost, setCsrfToken } from "./session";
import { networkProblem, problemCode } from "./errors";
export { configureAuth, setCsrfToken };

/** Raised for every non-2xx answer; carries the RFC 9457 problem details sent by the server. */
export class ApiError extends Error {
  constructor(public problem: Problem) { super(problem.title); this.name = "ApiError"; }
}

async function problemFrom(res: Response): Promise<Problem> {
  try {
    const j = await res.json();
    return {
      code: j.code, message: j.message, details: j.details, request_id: j.request_id,
      type: j.type, title: j.title ?? j.message ?? res.statusText, status: j.status ?? res.status,
      detail: j.detail ?? j.details ?? j.message,
    };
  } catch {
    return { title: res.statusText || "Request failed", status: res.status };
  }
}

type QueryValue = string | number | boolean | null | undefined | (string | number)[];
function withQuery(path: string, query?: Record<string, QueryValue>): string {
  if (!query) return path;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    (Array.isArray(value) ? value : [value]).forEach((item) => params.append(key, String(item)));
  });
  const suffix = params.toString();
  return suffix ? `${path}?${suffix}` : path;
}

type Retry = { refreshed?: boolean; csrf?: boolean };
const NO_REFRESH = ["/auth/login", "/auth/refresh", "/auth/logout"];
const DEAD_SESSION = ["token-revoked", "token-invalid", "unauthorized",
  "token-expired"];

function isStateChanging(method: string) { return !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase()); }
function jsonInit(method: string, body?: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

async function request<T>(path: string, init: RequestInit = {}, tried: Retry = {}): Promise<T> {
  const method = init.method ?? "GET";
  const headers = new Headers(init.headers);
  const token = csrfValue();
  if (isStateChanging(method) && token) headers.set("X-CSRF-Token", token);
  let res: Response;
  try { res = await fetch(`/api${path}`, { ...init, headers, credentials: "include" }); }
  catch { throw new ApiError(networkProblem); }
  if (!res.ok) {
    const problem = await problemFrom(res);
    const code = problemCode(problem);
    if (res.status === 401 && code === "token-expired" && !tried.refreshed && !NO_REFRESH.includes(path)) {
      if (await refreshSession()) return request<T>(path, init, { ...tried, refreshed: true });
    }
    if (res.status === 403 && code === "csrf-failed" && !tried.csrf && path !== "/auth/me") {
      const me = await request<Me>("/auth/me", {}, { csrf: true });
      if (me.csrf_token) setCsrfToken(me.csrf_token);
      return request<T>(path, init, { ...tried, csrf: true });
    }
    if (res.status === 401 && path !== "/auth/login") {
      sessionLost(DEAD_SESSION.includes(code ?? ""));
    }
    throw new ApiError(problem);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Upload with progress: fetch cannot report upload progress, XMLHttpRequest can. */
export function uploadFiles(files: File[], edition: string, onProgress: (loaded: number, total: number) => void): Promise<ImportDetail> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    if (edition.trim()) form.append("edition", edition.trim());
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/imports");
    xhr.withCredentials = true;
    const token = csrfValue();
    if (token) xhr.setRequestHeader("X-CSRF-Token", token);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded, e.total); };
    xhr.onerror = () => reject(new ApiError({ title: "Cannot reach the loading module", status: 0, detail: "Is `python -m eba_ingest serve` running?" }));
    xhr.onload = () => {
      let body: unknown = null;
      try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as ImportDetail);
      else {
        const j = (body ?? {}) as Partial<Problem>;
        reject(new ApiError({ type: j.type, title: j.title ?? "Request failed", status: j.status ?? xhr.status, detail: j.detail }));
      }
    };
    xhr.send(form);
  });
}

/** The backend answers `items`; older mocks use `rows`. Expose both. */
function mlPage<T>(p: Promise<MlPage<T>>): Promise<MlPage<T>> {
  return p.then((v) => ({ ...v, rows: v.rows ?? v.items ?? [] }));
}

/** Lists answer `rows` (contract) or `items`; never leave it undefined. */
function rowsOf<T extends { rows: unknown[]; total: number }>(
  p: Promise<T>,
): Promise<T> {
  return p.then((v) => {
    const alt = (v as { items?: T["rows"] } | null)?.items;
    const rows = v?.rows ?? alt ?? [];
    return { ...v, rows, total: v?.total ?? rows.length } as T;
  });
}

export const api = {
  login: async (credentials: LoginRequest) => { const session = await request<SessionOut>("/auth/login", jsonInit("POST", credentials)); setCsrfToken(session.csrf_token); return session; },
  me: async () => { const value = await request<Me>("/auth/me"); if (value.csrf_token) setCsrfToken(value.csrf_token); return value; },
  logout: async () => { try { await request<Record<string, unknown>>("/auth/logout", jsonInit("POST")); } finally { broadcastLogout(); sessionLost(false); } },
  refresh: refreshSession,
  adminUsers: () => request<ManagedUser[]>("/admin/users"),
  createUser: (body: NewUser) => request<ManagedUser>("/admin/users", jsonInit("POST", body)),
  updateUser: (id: number, body: UserChange) => request<ManagedUser>(`/admin/users/${id}`, jsonInit("PATCH", body)),
  resetPassword: (id: number, body: PasswordReset) => request<ManagedUser>(`/admin/users/${id}/password`, jsonInit("POST", body)),
  audit: (query?: { limit?: number; offset?: number }) => request<AuditRow[]>(withQuery("/admin/audit", query)),
  health: () => request<Health>("/health"),
  meta: () => request<Meta>("/meta"),
  job: (id: number) => request<JobInfo>(`/jobs/${id}`),
  importJobs: (id: number) => request<JobInfo[]>(`/imports/${id}/jobs`),
  config: () => request<AppConfig>("/config"),
  imports: () => request<ImportSummary[]>("/imports"),
  importOne: (id: number) => request<ImportDetail>(`/imports/${id}`),
  dropStaging: (id: number) => request<DroppedStaging>(withQuery(`/imports/${id}/staging`, { confirm: id }), { method: "DELETE" }),
  queueLoad: (id: number) => request<LoadQueued>(`/imports/${id}/load`, { method: "POST" }),
  upload: uploadFiles,
  processingConfig: () => request<ProcessingConfig>("/processing/config"),
  periods: () => request<PublicPeriod[]>("/public/periods"),
  publicPreview: (versionId: number, dataset: string, query?: { page?: number; page_size?: number }) =>
    request<PublicPreview>(withQuery(`/public/versions/${versionId}/datasets/${encodeURIComponent(dataset)}/preview`, query)),
  publicAnalysisPeriods: () => request<PublicPeriod[]>("/public/periods"),
  publicAnalysisPreview: (versionId: number, dataset: PublicDataset, query?: { page?: number; page_size?: number }) =>
    request<PublicPreview>(withQuery(`/public/versions/${versionId}/datasets/${encodeURIComponent(dataset)}/preview`, query)),
  publicProfile: (versionId: number, dataset: PublicDataset) =>
    request<PublicProfile>(`/public/versions/${versionId}/datasets/${encodeURIComponent(dataset)}/profile`),
  publicHistogram: (versionId: number, dataset: PublicDataset, query: { item: string; period: string; bins?: number }) =>
    request<PublicHistogram>(withQuery(`/public/versions/${versionId}/datasets/${encodeURIComponent(dataset)}/histogram`, query)),
  publicAggregate: (versionId: number, dataset: PublicDataset, query: {
    item: string; period: string; function?: "sum" | "avg" | "min" | "max" | "count";
  }) => request<PublicAggregate>(withQuery(`/public/versions/${versionId}/datasets/${encodeURIComponent(dataset)}/aggregate`, query)),
  publicScatter: (versionId: number, dataset: PublicDataset, query: { item_x: string; item_y: string; period: string }) =>
    request<PublicScatter>(withQuery(`/public/versions/${versionId}/datasets/${encodeURIComponent(dataset)}/scatter`, query)),
  reportTypes: () => request<ReportType[]>("/public/report-types"),
  reportYears: (type: string) => request<ReportYear[]>(`/public/report-types/${encodeURIComponent(type)}/years`),
  reportQuarters: (type: string, year: number) => request<ReportQuarter[]>(`/public/report-types/${encodeURIComponent(type)}/years/${year}/quarters`),
  banks: (query?: { page?: number; page_size?: number; country?: string; search?: string }) =>
    rowsOf(request<BankList>(withQuery("/public/banks", query))),
  bankPanel: (id: number) => request<PanelSeries>(`/public/banks/${id}/panel`),
  panelFeatures: () => request<PanelFeatures>("/public/panel/features"),
  crossSection: (query: { period: string; feature: string; exclude_specialist?: boolean }) =>
    request<CrossSection>(withQuery("/public/panel/cross-section", query)),
  indicatorSeries: (id: number, bankId: number) =>
    request<IndicatorSeries>(withQuery(`/public/indicators/${id}/series`, { bank_id: bankId })),
  alertProfiles: () => request<AlertProfile[]>("/public/alerts/profiles"),
  alertSummary: (profile?: string) => request<AlertSummaryResponse>(withQuery("/public/alerts/summary", { profile })),
  alerts: (query: { period: string; profile?: string; exclude_specialist?: boolean; page?: number; page_size?: number; level?: string }) =>
    rowsOf(request<AlertListResponse>(withQuery("/public/alerts", query))),
  bnmBanks: () => request<BnmBanks>("/bnm/banks"),
  bnmPeriods: () => request<BnmPeriods>("/bnm/periods"),
  bnmStatus: (profile: string, period?: string) =>
    request<BnmStatus>(withQuery("/bnm/status", { profile, period })),
  bnmSeries: (id: string) =>
    request<BnmSeries>(`/bnm/banks/${encodeURIComponent(id)}/series`),
  bnmQuarter: (id: string, period: string) => request<BnmQuarter>(
    `/bnm/banks/${encodeURIComponent(id)}/quarters/${period}`),
  bankAlerts: (bankId: number, profile?: string) =>
    request<BankAlerts>(withQuery(`/public/banks/${bankId}/alerts`, { profile })),
  alert: (alertId: number) => request<AlertDetail>(`/public/alerts/${alertId}`),
  datasets: (importId: number) => request<DatasetSummary[]>(`/imports/${importId}/datasets`),
  dataset: (fileId: number) => request<DatasetSummary>(`/datasets/${fileId}`),
  preview: (fileId: number, query?: {
    page?: number; page_size?: number; sort?: string; order?: "asc" | "desc"; period?: string;
    lei?: string; item?: string; dim?: string[]; exclude_aggregate?: boolean;
  }) => request<PreviewPage>(withQuery(`/datasets/${fileId}/preview`, query)),
  items: (fileId: number, query?: { q?: string; page?: number; page_size?: number; period?: string; exclude_aggregate?: boolean }) =>
    request<ItemPage>(withQuery(`/datasets/${fileId}/items`, query)),
  profile: (fileId: number, query?: { distinct?: boolean; top?: number; period?: string; exclude_aggregate?: boolean }) =>
    request<ProfileResponse>(withQuery(`/datasets/${fileId}/profile`, query)),
  nulls: (fileId: number, query?: { by?: "period" | "item"; columns?: string[]; limit?: number; exclude_aggregate?: boolean }) =>
    request<NullAnalysis>(withQuery(`/datasets/${fileId}/nulls`, query)),
  histogram: (fileId: number, query: {
    item: string; period?: string; bins?: number; scale?: "linear" | "log"; clip?: "none" | "p01-p99" | "iqr";
    dim?: string[]; exclude_aggregate?: boolean;
  }) => request<HistogramResponse>(withQuery(`/datasets/${fileId}/histogram`, query)),
  scatter: (fileId: number, query: {
    x_item: string; y_item: string; x_period: string; y_period: string;
    agg?: "single" | "sum" | "mean" | "min" | "max"; dim?: string[]; max_points?: number; exclude_aggregate?: boolean;
  }) => request<ScatterResponse>(withQuery(`/datasets/${fileId}/scatter`, query)),
  queueValidation: (importId: number) => request<ValidationQueued>(`/imports/${importId}/validation`, { method: "POST" }),
  validation: (importId: number) => request<ValidationState>(`/imports/${importId}/validation`),
  mlOptions: () => request<MlOptions>("/ml/options"),
  mlDatasets: (query?: { page?: number; page_size?: number }) => mlPage(request<MlPage<MlDataset>>(
    withQuery("/ml/datasets", query))),
  mlDataset: (id: number) => request<MlDataset>(`/ml/datasets/${id}`),
  createMlDataset: (body: Record<string, unknown>) => request<MlDataset>("/ml/datasets", jsonInit("POST", body)),
  mlExperiments: (query?: { page?: number; page_size?: number }) => mlPage(request<MlPage<MlExperiment>>(
    withQuery("/ml/experiments", query))),
  mlExperiment: (id: number) => request<MlExperiment>(`/ml/experiments/${id}`),
  createMlExperiment: (body: Record<string, unknown>) => request<MlExperiment>("/ml/experiments", jsonInit("POST", body)),
  cancelMlExperiment: (id: number) => request<MlExperiment>(`/ml/experiments/${id}/cancel`, jsonInit("POST")),
  mlModels: (query?: { page?: number; page_size?: number; status?: string }) => mlPage(request<MlPage<MlModel>>(
    withQuery("/ml/models", query))),
  mlModel: (id: number) => request<MlModel>(`/ml/models/${id}`),
  promoteMlModel: (id: number) => request<MlModel>(`/ml/models/${id}/champion`, jsonInit("POST")),
  archiveMlModel: (id: number) => request<MlModel>(withQuery(`/ml/models/${id}/archive`, { confirm: id }), jsonInit("POST")),
  deleteMlModel: (id: number, modelName: string) => request<Record<string, unknown>>(`/ml/models/${id}`, { ...jsonInit("DELETE", { model_name: modelName }) }),
  mlBankScores: (bankId: number, period?: string) => request<MlBankScores>(
    withQuery(`/ml/banks/${bankId}/scores`, { period })),
  mlBankHistory: (bankId: number, modelId?: number) => request<MlBankHistory>(
    withQuery(`/ml/banks/${bankId}/history`, { model_id: modelId })),
  mlPredictions: (query?: { page?: number; page_size?: number; champion_only?: boolean }) => mlPage(request<MlPage<MlPrediction>>(
    withQuery("/ml/predictions", query))),
};
