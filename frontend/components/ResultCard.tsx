import type { EvaluateResponse, Scenario } from "@/lib/api";

// Result screen body.
export default function ResultCard({ result, scenario }: { result: EvaluateResponse; scenario: Scenario }) {
  const name = (id: string) => scenario.checklist.find((c) => c.concept_id === id)?.name ?? id;
  const won = result.result === "win";
  return (
    <div className="space-y-6 rounded-2xl border bg-white p-6">
      <div className={`rounded-xl p-6 text-center ${won ? "bg-green-100" : "bg-red-100"}`}>
        <p className="text-3xl font-black">{won ? "YOU WIN 🎉" : "YOU LOSE 💀"}</p>
        <p className="mt-2 text-5xl font-black">{result.score}<span className="text-xl">/100</span></p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="font-semibold">Techniques used</p>
          <ul className="mt-2 space-y-1 text-sm">
            {result.used.map((id) => <li key={id} className="text-green-700">✅ {name(id)}</li>)}
            {result.used.length === 0 && <li className="text-gray-400">None yet</li>}
          </ul>
        </div>
        <div>
          <p className="font-semibold">Missed</p>
          <ul className="mt-2 space-y-1 text-sm">
            {result.missed.map((id) => <li key={id} className="text-gray-500">⬜ {name(id)}</li>)}
          </ul>
        </div>
      </div>
      {result.red_flags_spotted.length > 0 && (
        <div>
          <p className="font-semibold">Red flags you spotted</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{result.red_flags_spotted.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </div>
      )}
      <div>
        <p className="font-semibold">Tips</p>
        <ul className="mt-2 list-disc pl-5 text-sm">{result.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
      </div>
      <div className="rounded-xl bg-yellow-50 p-4 text-sm">
        <p className="font-semibold">What was really going on</p>
        <p className="mt-1">{result.debrief}</p>
      </div>
    </div>
  );
}
