import type { Scenario } from "@/lib/api";

// Right column of the Game screen: ticks items as the player uses them.
export default function PlaybookChecklist({ scenario, hits }: { scenario: Scenario; hits: Set<string> }) {
  return (
    <aside className="rounded-2xl border bg-white p-5">
      <p className="text-xs font-semibold uppercase text-gray-500">Playbook</p>
      <ul className="mt-3 space-y-3">
        {scenario.checklist.map((item) => {
          const done = hits.has(item.concept_id);
          return (
            <li key={item.concept_id} className={`rounded-lg p-3 text-sm ${done ? "bg-green-50" : "bg-gray-50"}`}>
              <p className="font-semibold">{done ? "✅" : "⬜"} {item.name}</p>
              <p className="text-gray-600">{item.hint}</p>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
