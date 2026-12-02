import type { components, operations } from "./generated";
import { request, withQuery } from "./client";

type S = components["schemas"];
type PreviewOp = operations["preview_public_analysis"];

/** Dataset names of the openapi enum (path parameter `dataset`). */
export type Dataset = PreviewOp["parameters"]["path"]["dataset"];
/** The four base datasets; tr_* are aliases of the same data. */
export const DATASETS: Dataset[] = ["oth", "cre", "mrk", "sov"];

export type Health = S["Health"];
export type PublicPeriod = S["PublicPeriod"];
export type Preview = S["Preview"];
export type Profile = S["Profile"];
export type Histogram = S["Histogram"];
export type Aggregate = S["Aggregate"];
export type Scatter = S["Scatter"];
export type AggregateFunction = NonNullable<
  operations["aggregate_public_analysis"]["parameters"]["query"]
>["function"];
export const AGGREGATES: NonNullable<AggregateFunction>[] = [
  "sum", "avg", "min", "max", "count",
];

const base = (version: number, dataset: Dataset) =>
  `/public/versions/${version}/datasets/${encodeURIComponent(dataset)}`;

export const publicData = {
  /** Details need a login; `/health` only answers `{status}`. */
  healthDetails: () => request<Health>("/health/details"),
  periods: () => request<PublicPeriod[]>("/public/periods"),
  preview: (v: number, d: Dataset,
    q?: { page?: number; page_size?: number }) =>
    request<Preview>(withQuery(`${base(v, d)}/preview`, q)),
  profile: (v: number, d: Dataset) =>
    request<Profile>(`${base(v, d)}/profile`),
  histogram: (v: number, d: Dataset,
    q: { item: string; period: string; bins?: number }) =>
    request<Histogram>(withQuery(`${base(v, d)}/histogram`, q)),
  aggregate: (v: number, d: Dataset, q: {
    item: string; period: string; function?: NonNullable<AggregateFunction>;
  }) => request<Aggregate>(withQuery(`${base(v, d)}/aggregate`, q)),
  scatter: (v: number, d: Dataset,
    q: { item_x: string; item_y: string; period: string }) =>
    request<Scatter>(withQuery(`${base(v, d)}/scatter`, q)),
};
