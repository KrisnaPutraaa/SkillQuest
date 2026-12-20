import type { Scenario } from "@/lib/api";
import Meter from "./Meter";

// Left column of the Game screen.
export default function MissionCard({ scenario, meter }: { scenario: Scenario; meter: number }) {
  return (
    <aside className="space-y-4 rounded-2xl border bg-white p-5">
      <div>
        <p className="text-xs font-semibold uppercase text-gray-500">Mission</p>
        <p className="mt-1 font-semibold">{scenario.mission.objective}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase text-gray-500">Situation</p>
        <p className="mt-1 text-sm text-gray-700">{scenario.mission.situation}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase text-gray-500">Talking to</p>
        <p className="mt-1 text-sm"><b>{scenario.character.name}</b>, {scenario.character.role}</p>
      </div>
      <Meter label={scenario.meter_label} value={meter} />
    </aside>
  );
}
