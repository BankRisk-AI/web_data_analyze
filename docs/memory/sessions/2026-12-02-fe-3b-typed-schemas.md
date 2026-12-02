# FE-3b typed public analysis schemas

## Goal
Use the strict Profile/Histogram/Scatter schemas; drop shape.ts.

## Changes
- Regenerated src/api/generated.ts (npm run gen:api).
- HistogramChart/ScatterPlot take the typed response; null x/y dropped
  and counted; ProfileView is a Column/Nulls/Distinct table.
- New charts/AmountStats.tsx, sig3 in lib/format.ts; shape.ts deleted.

## Modified files
src/api/generated.ts, src/components/charts/*, ProfileView.tsx,
AnalysisViews.tsx, src/lib/format.ts, publicCharts/system tests.

## Verification
typecheck ok; vitest 191 passed; build ok (770 kB js, 226.8 kB gzip);
console.debug absent from dist (DEV-guarded in PublicExplorePage).

## Remaining work
Remove legacy free-form types in api/types.ts + client.ts if unused.

## Next step
Verify the live response shapes with a login.
