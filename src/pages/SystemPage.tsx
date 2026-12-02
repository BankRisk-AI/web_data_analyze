import { publicData } from "../api/publicData";
import { useAsync } from "../hooks/useAsync";
import { DataSection } from "./system/DataSection";
import { PeriodsSection } from "./system/PeriodsSection";
import { StatusSection } from "./system/StatusSection";

/** Each section loads and fails on its own. */
export function SystemPage() {
  const periods = useAsync(() => publicData.periods(), []);
  return (
    <div>
      <h1>System and public data</h1>
      <StatusSection />
      <PeriodsSection periods={periods} />
      {periods.data && periods.data.length > 0 &&
        <DataSection periods={periods.data} />}
    </div>
  );
}
