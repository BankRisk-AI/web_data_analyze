import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ModelDetailPage, ModelsPage, JobProgress } from "../pages/ModelsPages";
import { mockFetch } from "./helpers";

describe("ML read-only screens", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("renders and filters the model registry", async () => {
    mockFetch({ "GET /ml/models": () => ({
      rows: [
        { model_id: 1, name: "Logistic champion", algorithm: "logistic", target: "far", grid: "small", status: "ready", pooled_pr_auc: 0.81, pooled_roc_auc: 0.9, champion: true },
        { model_id: 2, name: "Forest", algorithm: "random_forest", target: "far", grid: "large", status: "archived" },
      ], total: 2, page: 1, page_size: 25,
    }) });
    render(<MemoryRouter><ModelsPage /></MemoryRouter>);
    expect(await screen.findByText("Logistic champion")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Algorithm"), { target: { value: "random" } });
    expect(screen.queryByText("Logistic champion")).not.toBeInTheDocument();
    expect(screen.getByText("Forest")).toBeInTheDocument();
  });

  it("hides empty optional detail sections and displays problem details", async () => {
    mockFetch({ "GET /ml/models/7": () => ({ status: 404, body: { title: "Model missing", detail: "No such model", status: 404, type: "model-not-found" } }) });
    render(<MemoryRouter initialEntries={["/models/7"]}><Routes><Route path="/models/:id" element={<ModelDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByText("Model missing")).toBeInTheDocument();
    expect(screen.getByText("No such model")).toBeInTheDocument();
    expect(screen.queryByText(/Global SHAP/)).not.toBeInTheDocument();
  });

  it("stops progress polling after a terminal status", async () => {
    vi.useFakeTimers();
    const fetch = mockFetch({ "GET /ml/experiments/4": () => ({ experiment_id: 4, status: "completed", progress: 100 }) });
    render(<JobProgress experiment={{ experiment_id: 4, status: "completed", progress: 100 }} />);
    expect(screen.getByText("completed")).toBeInTheDocument();
    vi.advanceTimersByTime(10000);
    expect(fetch.calls).toHaveLength(0);
    vi.useRealTimers();
  });
});
