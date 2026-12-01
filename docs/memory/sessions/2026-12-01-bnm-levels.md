# Session 2026-12-01: BNM levels, licence date, periods

- api/bnm.ts: BnmLevel, BnmPeriods, licence date; client bnmPeriods.
- pages/bnm/levels.ts (chartRows, levelKeys), LevelsTable.tsx,
  SeriesChart.tsx (stepAfter dashed lines, tooltip with source and
  "(to verify)"), BnmPage quarters from /bnm/periods, BankState date.
- No hard-coded thresholds; step at 2018Q3 comes from the API data.
- Tests: bnm.test.tsx (levels, sources, periods order, date); 90 pass,
  tsc clean, build OK (scratchpad).
- Not done: ratios still shown as raw fractions (audit D1); licence
  source still rendered as a link (audit A1).
