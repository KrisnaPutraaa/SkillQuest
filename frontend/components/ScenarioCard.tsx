import Link from "next/link";
import type { ScenarioCard as Card } from "@/lib/api";

// Scenario list card: locked / unlocked / completed. Eren: style freely, keep the props.
export default function ScenarioCard({
  scenario, unlocked, bestScore, completed,
}: { scenario: Card; unlocked: boolean; bestScore?: number; completed?: boolean }) {
  const body = (
    <div className={`flex items-center justify-between rounded-xl border p-5 ${unlocked ? "bg-white hover:shadow" : "bg-gray-100 opacity-60"}`}>
      <div>
        <p className="text-xs font-semibold uppercase text-gray-500">Level {scenario.level} · {scenario.difficulty}</p>
        <h3 className="text-lg font-bold">{scenario.title}</h3>
      </div>
      <div className="text-right text-sm">
        {!unlocked && <span>🔒 Locked</span>}
        {unlocked && completed && <span className="text-green-600">✅ Best {bestScore}/100</span>}
        {unlocked && !completed && <span className="text-blue-600">Play ▶</span>}
      </div>
    </div>
  );
  return unlocked ? <Link href={`/play/${scenario.id}`}>{body}</Link> : body;
}
