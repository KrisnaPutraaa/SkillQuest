import { Suspense } from "react";
import ScenarioListView from "./ScenarioListView";

// Screen 2: Scenario list (pick an unlocked level)
export default function Page() {
  return (
    <Suspense fallback={<p className="text-gray-400">Loading…</p>}>
      <ScenarioListView />
    </Suspense>
  );
}
