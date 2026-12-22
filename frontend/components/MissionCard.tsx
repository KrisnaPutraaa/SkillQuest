import type { Scenario } from "@/lib/api";
import Meter from "./Meter";
import Portrait from "./Portrait";

// Who you're talking to and how it's going. A side panel on desktop, a strip above the chat on phones.
export default function MissionCard({
  scenario,
  meter,
  focusHint,
}: {
  scenario: Scenario;
  meter: number;
  focusHint?: string;
}) {
  const { character, mission } = scenario;
  return (
    <aside className="flex bg-cat text-white lg:flex-col lg:overflow-y-auto">
      <Portrait character={character} className="w-24 shrink-0 self-end lg:mt-6 lg:w-full lg:max-w-48 lg:self-center" />
      <div className="min-w-0 flex-1 px-4 py-3 lg:bg-black/15 lg:p-6">
        <h1 className="text-2xl lg:text-4xl">{scenario.title}</h1>
        <p className="mt-1.5 hidden leading-snug lg:block">
          <b>{character.name}.</b> {character.role}
        </p>
        <div className="mt-2 lg:mt-5">
          <Meter label={scenario.meter_label} value={meter} />
        </div>
        <div className="mt-6 hidden space-y-3 leading-snug lg:block">
          <p className="font-bold">{mission.objective}</p>
          <p>{mission.situation}</p>
          {focusHint && (
            <p className="border-t border-white/25 pt-3 text-sm">
              <span className="font-bold text-brand">Focus from last run:</span> {focusHint}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
