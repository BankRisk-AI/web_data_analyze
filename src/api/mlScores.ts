/** Shapes of GET /ml/banks/{id}/scores and /history (openapi.yaml). */
export interface MlAlertSetting {
  setting: string;
  alert: boolean;
  threshold?: number | null;
  top_share?: number | null;
  note?: string | null;
}
export interface MlContribution {
  feature: string;
  base_indicator: string;
  is_missing_indicator: boolean;
  value?: number | null;
  contribution: number;
}
export interface MlTestMetrics {
  roc_auc?: number | null;
  pr_auc?: number | null;
  recall_top10?: number | null;
  precision_top10?: number | null;
  base_rate?: number | null;
  n_events?: number | null;
  ci_bank?: Record<string, number[] | null> | null;
}
export interface MlModelScore {
  model_id: number;
  name: string;
  algorithm: string;
  status: string;
  role: "champion" | "evaluation model";
  design?: string | null;
  test_metrics: MlTestMetrics;
  score?: number | null;
  rank?: number | null;
  n_scored?: number | null;
  percentile?: number | null;
  alerts: MlAlertSetting[];
  contributions: MlContribution[];
}
export interface MlNoScoreReason { code: string; message: string }
export interface MlBankScores {
  bank_id: number;
  period_end: string;
  models: MlModelScore[];
  no_score_reason?: MlNoScoreReason | null;
}
export interface MlHistoryPeriod {
  period_end: string;
  score: number;
  rank: number;
  n_scored: number;
  percentile: number;
  alerts: { setting: string; alert: boolean }[];
}
export interface MlBankHistory {
  bank_id: number;
  model: {
    model_id: number; name: string; algorithm: string;
    status: string; role: string;
  };
  periods: MlHistoryPeriod[];
}
