/** Documented shapes of the model registry (openapi.yaml). */
export interface CiBank {
  roc_auc?: number[] | null; pr_auc?: number[] | null;
  brier?: number[] | null; recall_top10?: number[] | null;
  precision_top10?: number[] | null;
}
export interface TestMetricsFull {
  roc_auc?: number | null; pr_auc?: number | null;
  base_rate?: number | null; brier?: number | null;
  recall_top10?: number | null; precision_top10?: number | null;
  ci_bank?: CiBank | null; ci_country?: CiBank | null;
  n_rows?: number | null; n_events?: number | null;
  n_banks?: number | null; n_countries?: number | null;
}
export interface CvScores { mean_pr_auc?: number | null }
export interface ModelCard {
  design?: string | null; design_full?: string | null;
  role?: string | null; default_alert_mode?: string | null;
  top_alert_share?: number | null; operating_point?: number | null;
  operating_point_name?: string | null; algorithm?: string | null;
  feature_set?: string | null; features?: string[] | null;
  label?: string | null; grid?: string | null;
  cv_scores?: CvScores | null; test_metrics?: TestMetricsFull | null;
  training?: { rows: number; events: number; start?: string | null;
    end?: string | null } | null;
  model_sha256?: string | null; dataset_sha256?: string | null;
  git_head?: string | null; note?: string | null;
}
export interface ModelRow {
  model_id: number; experiment_id: number; name: string; target: string;
  grid: string; algorithm: string; status: string; protected: boolean;
  created_at: string; hyperparameters?: Record<string, unknown> | null;
  artifact_sha256?: string | null; model_card?: ModelCard | null;
}
export interface ExperimentConfig {
  target?: string | null; grid?: string | null;
  feature_set?: string | null; algorithms?: string[] | null;
  seed?: number | null; budget?: number | null;
  folds?: number[] | null; design?: string | null;
}
export interface ExperimentRow {
  experiment_id: number; dataset_id: number; config: ExperimentConfig;
  seed: number; budget: number; status: string;
  /** Percent, 0-100 (not a fraction). */
  progress: number;
  metrics?: { cv?: CvScores | null; test?: TestMetricsFull | null } | null;
  artifact_refs?: { job_id?: number | null } | null;
  created_at: string; updated_at: string; protected: boolean;
}
