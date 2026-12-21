import type { Scenario } from "@/lib/api";

// Right column of the Game screen: ticks items as the player uses them.
export default function PlaybookChecklist({ scenario, hits }: { scenario: Scenario; hits: Set<string> }) {
  const doneCount = scenario.checklist.filter((c) => hits.has(c.concept_id)).length;
  const concepts = scenario.playbook?.concepts ?? [];
  const sources = scenario.playbook?.sources ?? [];

  return (
    <aside className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">Playbook</p>
        <span className="rounded-full border border-line bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted">
          {doneCount}/{scenario.checklist.length}
        </span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {scenario.checklist.map((item) => {
          const done = hits.has(item.concept_id);
          return (
            <li
              key={item.concept_id}
              className={`rounded-xl border p-3 text-sm transition ${
                done
                  ? "border-primary-line bg-primary-soft"
                  : "border-line bg-canvas/80"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="flex items-center gap-2 font-semibold text-ink">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      done
                        ? "border-primary bg-primary text-white"
                        : "border-line-strong bg-surface text-transparent"
                    }`}
                  >
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </span>
                  <span>{item.name}</span>
                </p>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-ink-subtle">+{item.points}</span>
              </div>
              <p className="mt-1.5 pl-7 text-xs leading-relaxed text-ink-muted">{item.hint}</p>
            </li>
          );
        })}
      </ul>

      {(concepts.length > 0 || sources.length > 0) && (
        <details className="group mt-4 border-t border-line pt-3">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-primary transition hover:text-primary-hover [&::-webkit-details-marker]:hidden">
            <span>Guide &amp; sources</span>
            <svg
              className="h-4 w-4 transition-transform group-open:rotate-180"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>

          <div className="mt-3 space-y-3 text-xs">
            {concepts.length > 0 && (
              <ul className="space-y-2">
                {concepts.map((c) => (
                  <li key={c.id} className="rounded-lg border border-line bg-canvas p-2.5">
                    <p className="font-semibold text-ink">{c.name}</p>
                    <p className="mt-0.5 leading-relaxed text-ink-muted">{c.summary}</p>
                  </li>
                ))}
              </ul>
            )}

            {sources.length > 0 && (
              <div className="border-t border-line pt-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle">Sources</p>
                <ul className="mt-1.5 space-y-1">
                  {sources.map((src, i) => {
                    const isUrl = src.url.startsWith("http://") || src.url.startsWith("https://");
                    return (
                      <li key={i} className="leading-snug text-ink-muted">
                        {isUrl ? (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-primary-line underline-offset-2 transition hover:text-primary"
                          >
                            {src.title}
                          </a>
                        ) : (
                          <span>{src.title}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </details>
      )}
    </aside>
  );
}
