import type { Scenario } from "@/lib/api";

// Right column of the Game screen: ticks items as the player uses them.
export default function PlaybookChecklist({ scenario, hits }: { scenario: Scenario; hits: Set<string> }) {
  const { concepts, sources } = scenario.playbook;

  return (
    <div>
      <h2 className="text-2xl">Your playbook</h2>
      <ul className="mt-4 space-y-4">
        {scenario.checklist.map((item) => {
          const done = hits.has(item.concept_id);
          return (
            <li key={item.concept_id} className="grid grid-cols-[1.25rem_1fr_auto] gap-x-3 leading-snug">
              <span
                aria-hidden="true"
                className={`mt-px flex h-5 w-5 items-center justify-center border-2 border-ink ${done ? "bg-brand" : ""}`}
              >
                {done && (
                  <svg className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M2 7.5l3.5 3.5L12 3" />
                  </svg>
                )}
              </span>
              <b>
                {item.name}
                {done && <span className="sr-only"> (used)</span>}
              </b>
              <span className="text-sm text-ink-muted tabular-nums">{item.points} pts</span>
              <span className="col-start-2 mt-0.5 text-sm text-ink-muted">{item.hint}</span>
            </li>
          );
        })}
      </ul>

      <details className="mt-6 border-t pt-4">
        <summary className="cursor-pointer font-bold">Read more on each technique</summary>
        <dl className="mt-3 space-y-3 text-sm leading-snug">
          {concepts.map((c) => (
            <div key={c.id}>
              <dt className="font-bold">{c.name}</dt>
              <dd className="mt-0.5 text-ink-muted">{c.summary}</dd>
            </div>
          ))}
        </dl>
        {sources.length > 0 && (
          <>
            <p className="mt-5 text-sm font-bold">Where this comes from</p>
            <ul className="mt-1 space-y-1.5 text-sm">
              {sources.map((src) => (
                <li key={src.title}>
                  {/^https?:\/\//.test(src.url) ? (
                    <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:decoration-2">
                      {src.title}
                    </a>
                  ) : (
                    src.title
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </details>
    </div>
  );
}
