import type { EvaluateResponse, Scenario } from "@/lib/api";

// Result screen body.
export default function ResultCard({ result, scenario }: { result: EvaluateResponse; scenario: Scenario }) {
  const name = (id: string) => scenario.checklist.find((c) => c.concept_id === id)?.name ?? id;
  const won = result.result === "win";

  return (
    <div className="space-y-6 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7">
      <div
        className={`rounded-2xl border p-6 text-center ${
          won
            ? "border-primary-line bg-primary-soft text-primary"
            : "border-danger-line bg-danger-soft text-danger"
        }`}
      >
        <p className="text-xs font-bold uppercase tracking-widest opacity-80">
          {won ? "Mission complete" : "Try another approach"}
        </p>
        <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {won ? "You won!" : "Not quite this time"}
        </p>
        <p className="mt-3 font-mono text-5xl font-extrabold tabular-nums text-ink sm:text-6xl">
          {result.score}
          <span className="ml-1 text-xl font-semibold text-ink-subtle">/100</span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-primary-line bg-primary-soft/50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Techniques used</p>
          <ul className="mt-2.5 space-y-2 text-sm">
            {result.used.map((id) => (
              <li key={id} className="flex items-center gap-2 font-medium text-ink">
                <svg className="h-4 w-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {name(id)}
              </li>
            ))}
            {result.used.length === 0 && <li className="text-ink-subtle">None yet — check the hints and try again.</li>}
          </ul>
        </div>

        <div className="rounded-xl border border-line bg-canvas p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Missed</p>
          <ul className="mt-2.5 space-y-2 text-sm">
            {result.missed.map((id) => (
              <li key={id} className="flex items-center gap-2 text-ink-muted">
                <svg className="h-4 w-4 shrink-0 text-ink-subtle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 12h6" />
                </svg>
                {name(id)}
              </li>
            ))}
            {result.missed.length === 0 && <li className="font-medium text-primary">Nothing missed — clean sweep!</li>}
          </ul>
        </div>
      </div>

      {result.red_flags_spotted.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Key moments spotted</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-muted">
            {result.red_flags_spotted.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      {result.tips.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-subtle">Tips for next time</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-muted">
            {result.tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl border border-accent-line bg-accent-soft p-4 text-sm leading-relaxed">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">What was really going on</p>
        <p className="mt-1.5 text-ink">{result.debrief}</p>
      </div>
    </div>
  );
}
