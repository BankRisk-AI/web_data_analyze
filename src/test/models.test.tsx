import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ExperimentDetailPage, ModelDetailPage, ModelsPage,
} from "../pages/ModelsPages";
import { mockFetch } from "./helpers";

const row = (over = {}) => ({
  model_id: 1, experiment_id: 4, name: "XGBoost champion",
  target: "far", grid: "T-7", algorithm: "xgboost", status: "champion",
  protected: true, created_at: "2026-11-01T10:00:00", hyperparameters: {
    max_depth: 4 }, artifact_sha256: "ab12", model_card: {
    design: "T-7 final", feature_set: "panel", training: { rows: 1200,
      events: 40, start: "2015Q1", end: "2019Q4" },
    cv_scores: { mean_pr_auc: 0.31 },
    test_metrics: { roc_auc: 0.71, pr_auc: 0.12, brier: 0.02,
      recall_top10: 0.38, precision_top10: 0.15, base_rate: 0.02,
      ci_bank: { recall_top10: [0.2, 0.5], roc_auc: [0.6, 0.8] },
      n_rows: 900, n_events: 30, n_banks: 80, n_countries: 20 } },
  ...over,
});
const at = (path: string, el: JSX.Element, route: string) => render(
  <MemoryRouter initialEntries={[path]}><Routes>
    <Route path={route} element={el} /></Routes></MemoryRouter>);

afterEach(() => vi.useRealTimers());

describe("ML read-only screens (documented fields only)", () => {
  it("renders and filters the registry from model_card metrics",
    async () => {
      mockFetch({ "GET /ml/models": () => ({ items: [row(),
        row({ model_id: 2, name: "Forest", algorithm: "random_forest",
          status: "validated", protected: false, model_card: null })],
      page: 1, page_size: 25 }) });
      render(<MemoryRouter><ModelsPage /></MemoryRouter>);
      expect(await screen.findByText("XGBoost champion")).toBeInTheDocument();
      expect(screen.getByText("0.710")).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText("Algorithm"),
        { target: { value: "random" } });
      expect(screen.queryByText("XGBoost champion")).toBeNull();
      expect(screen.getByText("Forest")).toBeInTheDocument();
    });

  it("shows problem details when the model is missing", async () => {
    mockFetch({ "GET /ml/models/7": () => ({ status: 404, body: {
      title: "Model missing", detail: "No such model", status: 404,
      type: "model-not-found" } }) });
    at("/models/7", <ModelDetailPage />, "/models/:id");
    expect(await screen.findByText("Model missing")).toBeInTheDocument();
  });

  it("detail shows metrics as percent and no undocumented sections",
    async () => {
      mockFetch({ "GET /ml/models/1": () => row() });
      at("/models/1", <ModelDetailPage />, "/models/:id");
      expect(await screen.findByText("XGBoost champion"))
        .toBeInTheDocument();
      const t = screen.getByRole("table", { name: "Test metrics table" });
      expect(t).toHaveTextContent("38.0 %");
      expect(t).toHaveTextContent("20.0–50.0 %");
      expect(t).toHaveTextContent("0.710");
      expect(screen.getByText(/1,200 rows, 40/)).toBeInTheDocument();
      expect(screen.queryByText(/SHAP/)).toBeNull();
      expect(screen.queryByText(/Fold metrics|Event evaluation/)).toBeNull();
    });

  it("experiment: progress in percent, polls only while active",
    async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      let n = 0;
      const exp = (status: string, progress: number) => ({
        experiment_id: 4, dataset_id: 2, config: { target: "far",
          grid: "T-7", algorithms: ["xgboost"] }, seed: 1, budget: 3,
        status, progress, created_at: "x", updated_at: "x",
        protected: false });
      const f = mockFetch({ "GET /ml/experiments/4": () => {
        n += 1; return n < 2 ? exp("running", 40) : exp("completed", 100);
      } });
      at("/experiments/4", <ExperimentDetailPage />, "/experiments/:id");
      expect(await screen.findByText(/40 %/)).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(5100);
      expect(await screen.findByText(/100 %/)).toBeInTheDocument();
      const calls = f.calls.length;
      await vi.advanceTimersByTimeAsync(20000);
      expect(f.calls.length).toBe(calls);
    });
});
