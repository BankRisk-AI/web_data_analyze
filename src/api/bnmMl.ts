import type { components } from "./generated";
import { request } from "./client";

type S = components["schemas"];
export type MlExplore = S["MlExploreResponse"];
export type MlRow = S["MlRow"];
export type MlCase = S["MlCase"];
export type MlRegime = S["MlRegime"];

/** Experimental scores of one BNM bank (login required). */
export const bnmMlExplore = (bankId: string) =>
  request<MlExplore>(
    `/bnm/banks/${encodeURIComponent(bankId)}/ml-explore`);
