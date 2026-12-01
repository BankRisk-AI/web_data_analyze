/** Shapes of the /bnm/* answers (openapi.yaml). */
export interface BnmRun {
  kind: string; label: string; run_date: string | null;
  source_sha256: string;
}
export interface BnmLicence {
  year: number; date?: string | null; note: string;
  source_url: string;
}
export interface BnmLevel {
  rule_id: string; indicator: string; kind: "minimum" | "buffer_band";
  level: number; band_from?: number | null; source: string;
  status?: string | null;
}
export interface BnmPeriods {
  run: BnmRun; notes: string[];
  periods: { period: string; regime: string }[];
}
export interface BnmBank {
  id: string; name: string; status: string;
  first_quarter: string; last_quarter: string;
  last_reported_quarter: string | null;
  licence_withdrawal: BnmLicence | null;
  historical_names: string[];
}
export interface BnmBanks {
  run: BnmRun; notes: string[]; banks: BnmBank[];
  benchmark: { name: string; role: string };
}
export interface BnmProfile {
  key: string; label: string; regulatory: boolean;
}
export interface BnmStatusBank {
  id: string; name: string; status: string; reason: string;
  triggered_rules: string[];
}
export interface BnmStatus {
  run: BnmRun; notes: string[]; profile: BnmProfile; period: string;
  regime: string; counts: Record<string, number>;
  banks: BnmStatusBank[];
}
export interface BnmIndicators {
  total_capital_ratio: number | null; tier1_ratio: number | null;
  cet1_ratio: number | null; npl_ratio: number | null;
  leverage_ratio: number | null; lcr: number | null;
  lcr_definition: string | null;
}
export interface BnmStatusCell { status: string | null; reason?: string | null }
export interface BnmSeriesPoint {
  period: string; regime: string; indicators: BnmIndicators;
  minima_profile?: string; minima?: BnmLevel[];
  status: Record<string, BnmStatusCell | null>;
}
export interface BnmSeries {
  run: BnmRun; notes: string[];
  bank: { id: string; name: string; status: string };
  profiles: BnmProfile[]; series: BnmSeriesPoint[];
}
export interface BnmRule {
  rule_id: string; family: string | null; severity: number | null;
  value: number | null; threshold: unknown;
  threshold_source: string | null; threshold_status: string | null;
}
export interface BnmProfileQuarter extends BnmProfile {
  status: string | null; reason?: string | null; rules: BnmRule[];
}
export interface BnmCheck {
  group: string; indicator: string; value: number | null;
  limit: number | null; limit_kind: string; counted: boolean;
  threshold_text: string | null; breach: boolean | null;
  note: string | null; limit_source: string; source_row?: number;
}
export interface BnmQuarter {
  run: BnmRun; notes: string[];
  bank: { id: string; name: string; status: string };
  period: string; regime: string; indicators: BnmIndicators;
  profiles: Record<string, BnmProfileQuarter>;
  descriptive_checks: BnmCheck[];
}
