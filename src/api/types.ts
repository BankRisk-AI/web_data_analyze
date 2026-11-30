// Mirror of the models in openapi.yaml (and eba_ingest/api.py). Keep both in sync.
export interface Pair { year: number; quarter: number; banks: number; rows: number }
export interface FileReport {
  name: string; size_bytes: number; sha256: string; file_type: string; recognised?: boolean | null; encoding: string;
  seconds?: number;
  rows?: number | null; aggregate_rows?: number | null; columns?: string[] | null; reason?: string | null;
  staging_table?: string | null; file_id?: number | null; pairs: Pair[]; warnings: string[];
}
export type ImportStatus = "uploaded" | "rejected" | "validated" | "approved" | "loaded" | "failed" | "cancelled" | "validating" | "loading";
export interface ImportDetail {
  import_id: number; status: ImportStatus; files: FileReport[]; seconds?: number;
  error?: string | null; edition_label?: string | null; created_at?: string | null; created_by?: string | null;
  has_staging: boolean; job_id?: number | null; job_status?: string | null; progress?: number; progress_message?: string | null;
}
export interface ImportSummary {
  import_id: number; status: ImportStatus; edition_label: string | null; created_at: string; created_by: string | null;
  files: number; file_names: string[]; error: string | null; has_staging: boolean;
  job_status?: string | null; progress?: number; progress_message?: string | null;
}
export interface AppConfig { max_upload_mb: number; accepted_extensions: string[]; authentication: boolean }
export type UserRole = "user" | "admin" | string;
export interface UserOut { user_id: number; username: string; role: UserRole }
export interface Me extends UserOut { csrf_token?: string | null }
export interface SessionOut { user: UserOut; csrf_token: string; access_expires_in: number }
export interface LoginRequest { username: string; password: string }
export interface Problem {
  code?: string; message?: string; details?: string | null; request_id?: string;
  type?: string; title: string; status: number; detail?: string | null;
}
export interface ManagedUser extends UserOut {
  is_active: boolean; locked: boolean; last_login_at?: string | null; created_at?: string | null;
}
export interface NewUser { username: string; password: string; role?: UserRole }
export interface UserChange { role?: UserRole | null; is_active?: boolean | null }
export interface PasswordReset { new_password: string }
export interface AuditRow {
  audit_id: number; user_id?: number | null; request_id?: string | null; action: string;
  entity?: string | null; entity_id?: string | null; detail?: Record<string, unknown> | null;
  outcome: string; at: string;
}
export interface LoadQueued { job_id: number; status: string; created: boolean }

export interface QueueState { pending: number; processing: number; failed_last_24h: number; oldest_pending_seconds?: number | null }
export interface Health { status: string; version: string; database: boolean; modules: string[]; queue?: QueueState | null; worker_hint?: string | null }
export interface ProblemType { type: string; status: number; title: string }
export interface Meta { import_statuses: string[]; job_statuses: string[]; job_kinds: string[]; file_types: string[]; problem_types: ProblemType[] }
export interface JobInfo {
  job_id: number; import_id: number; kind: string; status: string; progress: number; message?: string | null;
  attempts: number;
  error?: string | null; created_at: string; started_at?: string | null; finished_at?: string | null;
}
export interface DroppedStaging { dropped: number }

export interface ColumnInfo { name: string; role: string; position?: number | null }
export interface PeriodInfo { period: string; year: number; quarter: number; banks: number; rows: number }
export interface DatasetSummary {
  file_id: number; import_id: number; file_name: string; file_type: string; rows: number;
  columns: ColumnInfo[]; periods: PeriodInfo[];
}
export interface PreviewPage {
  file_id: number; columns: ColumnInfo[]; rows: Record<string, unknown>[]; total: number;
  page: number; page_size: number; pages: number; sort?: string | null; order: string; elapsed_ms: number;
}
export interface ItemRow {
  item: string; label?: string | null; rows: number; banks: number; null_amount: number;
  non_numeric_amount: number; labels: number;
}
export interface ItemPage { file_id: number; items: ItemRow[]; total: number; page: number; page_size: number; pages: number; elapsed_ms: number }
export interface TopValue { value?: string | null; count: number }
export interface ColumnProfile {
  name: string; role: string; non_null: number; nulls: number; null_pct: number;
  distinct?: number | null; min_length?: number | null; max_length?: number | null; top_values: TopValue[];
}
export interface AmountSummary {
  numeric: number; non_numeric: number; min?: number | null; max?: number | null; mean?: number | null;
}
export interface ProfileResponse { file_id: number; rows: number; columns: ColumnProfile[]; amount: AmountSummary; elapsed_ms: number }
export interface NullGroup {
  group: string; label?: string | null; rows: number; nulls: Record<string, number>; null_pct: Record<string, number>;
}
export interface NullAnalysis { file_id: number; by: string; columns: string[]; groups: NullGroup[]; elapsed_ms: number }
export interface HistogramBin { x0: number; x1: number; count: number }
export interface HistogramStats {
  min: number; p01: number; p25: number; median: number; p75: number; p99: number; max: number; mean: number; std?: number | null;
}
export interface ValueRange { lo: number; hi: number }
export interface HistogramResponse {
  file_id: number; item: string; label?: string | null; period?: string | null; rows: number; n: number;
  nulls: number; non_numeric: number; non_positive: number; scale: string; clip: string; bins: HistogramBin[];
  stats?: HistogramStats | null; range?: ValueRange | null; outside: number; note?: string | null; elapsed_ms: number;
}
export interface ScatterAxis { item: string; period: string; label?: string | null }
export interface ScatterPoint { lei: string; country?: string | null; x: number; y: number }
export interface ScatterStats { pearson?: number | null; spearman?: number | null }
export interface ScatterResponse {
  file_id: number; agg: string; x: ScatterAxis; y: ScatterAxis; n_pairs: number; points: ScatterPoint[];
  sampled: boolean; max_points: number; stats: ScatterStats; elapsed_ms: number;
}
export interface RuleInfo { id: string; title: string; severity: string; description: string }
export interface ProcessingConfig {
  default_page_size: number; max_page_size: number; default_bins: number; max_bins: number;
  default_scatter_points: number; max_scatter_points: number; max_top_values: number; query_timeout_seconds: number;
  aggregations: string[]; scales: string[]; clips: string[]; severities: string[]; column_roles: string[]; validation_rules: RuleInfo[];
}
export interface IssueModel {
  rule: string; title: string; severity: string; status: string; affected_rows: number; detail: string; examples: Record<string, unknown>[];
}
export interface FileValidationModel {
  file_id: number; file_name: string; file_type: string; rows: number; errors: number; warnings: number; infos: number; issues: IssueModel[];
}
export interface ValidationSummary { errors: number; warnings: number; infos: number; can_proceed: boolean }
export interface ValidationReportModel {
  import_id: number; generated_at: string; seconds: number; summary: ValidationSummary; files: FileValidationModel[];
}
export interface ValidationJob {
  job_id: number; status: string; progress: number; message?: string | null; error?: string | null;
  created_at: string; finished_at?: string | null;
}
export interface ValidationQueued { job_id: number; status: string; created: boolean }
export interface ValidationState {
  import_id: number; import_status?: string | null; job?: ValidationJob | null; report?: ValidationReportModel | null;
}
export interface PublicPeriod {
  version_id: number; year: number; quarter: number; period_end: string; import_id: number;
  rows_oth: number; rows_cre: number; rows_mrk: number;
}
export interface PublicPreview {
  version_id: number; dataset: string; columns: string[]; rows: Record<string, unknown>[];
  total: number; page: number; page_size: number; pages: number;
}
export type PublicDataset = "oth" | "cre" | "mrk" | "tr_oth" | "tr_cre" | "tr_mrk";
export interface PublicProfile {
  version_id: number; dataset: string; rows: number;
  columns: Record<string, unknown>[]; amount: Record<string, unknown>;
}
export interface PublicHistogram {
  version_id: number; dataset: string; item: string; period: string; rows: number;
  bins: Record<string, unknown>[]; stats: Record<string, unknown>;
}
export interface PublicAggregate {
  version_id: number; dataset: string; item: string; period: string;
  function: string; value: number | null;
}
export interface PublicScatter {
  version_id: number; dataset: string; item_x: string; item_y: string;
  period: string; points: Record<string, unknown>[];
}
export interface ReportType { name: string; label: string; datasets: string[] }
export interface ReportYear { year: number }
export interface ReportQuarter { period: string; quarter: string; reporting_date: string }
export interface BankSummary {
  bank_id: number; lei: string; name: string | null; country: string | null;
  first_period: string | null; last_period: string | null; periods: number; specialist_institution: boolean;
}
export interface BankList { rows: BankSummary[]; total: number; page: number; page_size: number }
export interface FeatureDefinition {
  name: string; label: string; formula: string; unit: string; first_period: string; risk_direction: string;
}
export interface PanelFeatures { features: FeatureDefinition[]; flags: Record<string, string> }
export interface PanelSeries { bank_id: number; periods: Record<string, unknown>[] }
export interface CrossSection { period: string; feature: string; values: Record<string, unknown>[] }
export interface IndicatorSeries { indicator_id: number; bank_id: number; rows: Record<string, unknown>[] }
export interface AlertProfile {
  profile_name: string; version: string | null; sha: string; frozen: boolean | null;
  created_at: string; rule_count: number; families: string[];
}
export interface AlertSummary { period: string; counts: Record<string, number>; shares: Record<string, number> }
export interface AlertSummaryResponse { profile_name: string; profile_sha256: string; periods: AlertSummary[] }
export interface AlertListItem {
  alert_id: number; bank_id: number; lei: string; bank_name: string | null; period: string;
  level: string; reason: string | null; family_scores: Record<string, unknown> | null;
}
export interface AlertListResponse { rows: AlertListItem[]; total: number; page: number; page_size: number }
export interface AlertDetail {
  alert_id: number; bank_id: number; version_id: number; period: string; level: string;
  score: number | null; reason: string | null; family_scores: Record<string, unknown> | null;
  rules: Record<string, unknown>[]; profile_name: string; profile_version: string | null; profile_sha256: string;
}
export interface BankAlerts { bank_id: number; rows: Record<string, unknown>[] }

/** ML responses are currently untyped objects in openapi.yaml; these are the stable read fields. */
export interface MlPage<T> { rows: T[]; items?: T[]; total: number; page: number; page_size: number; pages?: number }
export type MlRecord = Record<string, unknown>;
export type MlOptions = MlRecord;
export type MlDataset = MlRecord;
export type MlExperiment = MlRecord;
export type MlModel = MlRecord;
export type MlPrediction = MlRecord;
