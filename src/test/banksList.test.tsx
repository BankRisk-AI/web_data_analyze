import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { BanksPage } from "../pages/PublicPages";
import { mockFetch } from "./helpers";

const row = { bank_id: 1, lei: "L1", name: "Alpha", country: "MD",
  first_period: "2020Q1", last_period: "2024Q4", periods: 20,
  specialist_institution: false };

describe("banks list", () => {
  it("renders the contract shape (rows)", async () => {
    mockFetch({ "GET /public/banks": () => ({ rows: [row], total: 1,
      page: 1, page_size: 25 }) });
    render(<MemoryRouter><BanksPage /></MemoryRouter>);
    expect(await screen.findByText("Alpha")).toBeInTheDocument();
  });
  it("accepts an items shape and survives a body without a list",
    async () => {
      mockFetch({ "GET /public/banks": () => ({ items: [row], total: 1,
        page: 1, page_size: 25 }) });
      const { unmount } = render(<MemoryRouter><BanksPage /></MemoryRouter>);
      expect(await screen.findByText("Alpha")).toBeInTheDocument();
      unmount();
      mockFetch({ "GET /public/banks": () => ({ ok: true }) });
      render(<MemoryRouter><BanksPage /></MemoryRouter>);
      expect(await screen.findByText("No banks found.")).toBeInTheDocument();
    });
});
