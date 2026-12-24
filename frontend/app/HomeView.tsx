"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Notice from "@/components/Notice";
import Portrait from "@/components/Portrait";
import { api, type Category, type Scenario } from "@/lib/api";
import { groupByDomain } from "@/lib/domains";
import { loadLevels } from "@/lib/levels";

function DomainIcon({ id }: { id: string }) {
  if (id === "everyday-money") {
    return (
      <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z" />
        <path d="M9.5 12l1.8 1.8 3.5-3.6" />
      </svg>
    );
  }
  if (id === "career-workplace") {
    return (
      <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2" />
        <path d="M3 13h18" />
      </svg>
    );
  }
  if (id === "tech-safety") {
    return (
      <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
        <path d="M8.5 11l1.8 1.8 3.2-3.6" />
      </svg>
    );
  }
  return (
    <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  );
}

export default function HomeView() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [levels, setLevels] = useState<Record<string, Scenario[]>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cats = await api.categories();
        const entries = await Promise.all(
          cats
            .filter((c) => c.status === "live")
            .map(async (c) => [c.id, await loadLevels(c.id).catch(() => [])] as const)
        );
        if (!active) return;
        setLevels(Object.fromEntries(entries));
        setCategories(cats);
      } catch (e) {
        if (active) setError(String(e));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const domains = categories ? groupByDomain(categories) : [];
  const cast = categories
    ? categories
        .filter((c) => c.status === "live")
        .flatMap((c) => levels[c.id] ?? [])
        .filter((s) => Boolean(s.character.avatar))
    : [];

  return (
    <>
      <div className="overflow-hidden bg-brand">
        <div className="wrap pt-8 sm:pt-12">
          <h1 className="max-w-[22ch] text-[clamp(2.9rem,8vw,6.25rem)]">Everyone here wants something from you.</h1>
          <p className="mt-5 max-w-[46ch] text-lg leading-snug">
            Pick a domain, choose a skill to practice, and chat with an AI character who pushes back like a real person.
          </p>
          {/* The whole cast, shoulder to shoulder */}
          <div aria-hidden="true" className="mt-8 flex h-[19vw] max-h-56 items-end justify-center sm:mt-6">
            {cast.map((s) => (
              <Portrait
                key={s.id}
                character={s.character}
                className={cast.length > 6 ? "-mx-[1.2%] min-w-0 flex-1 max-w-40" : "-mx-[1.6%] w-[21%] max-w-64 shrink-0"}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="wrap py-10 sm:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-4">
          <h2 className="text-3xl sm:text-4xl">Pick a domain</h2>
          <p className="text-sm text-ink-muted">Domain &rarr; Skill category &rarr; Level &rarr; Chat</p>
        </div>

        {error && (
          <div className="mt-6">
            <Notice>Can&apos;t reach the backend: {error}</Notice>
          </div>
        )}
        {!categories && !error && <p className="mt-6 text-ink-muted">Loading domains…</p>}

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {domains.map((domain) => {
            const domainCast = domain.categories
              .filter((c) => c.status === "live")
              .flatMap((c) => levels[c.id] ?? [])
              .filter((s) => Boolean(s.character.avatar))
              .slice(0, 3);
            const comingSoonCount = domain.categories.length - domain.liveCount;
            const statusText =
              domain.liveCount > 0
                ? comingSoonCount > 0
                  ? `${domain.liveCount} live · ${comingSoonCount} soon`
                  : `${domain.liveCount} live`
                : `${comingSoonCount} coming soon`;

            return (
              <Link
                key={domain.id}
                href={`/domain/${domain.id}`}
                data-domain={domain.id}
                className="group flex flex-col border-2 border-ink bg-paper transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)]"
              >
                <div className="flex h-36 items-end justify-between overflow-hidden bg-cat px-5 pt-4 text-white">
                  <div className="self-start">
                    <span className="inline-block bg-black/25 px-2 py-0.5 text-xs font-bold uppercase tracking-wide">
                      {statusText}
                    </span>
                  </div>
                  {domainCast.length > 0 ? (
                    <div aria-hidden="true" className="flex items-end -space-x-4">
                      {domainCast.map((s) => (
                        <Portrait key={s.id} character={s.character} className="w-24 shrink-0 sm:w-28" />
                      ))}
                    </div>
                  ) : (
                    <div className="pb-4 opacity-90">
                      <DomainIcon id={domain.id} />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-2xl font-extrabold tracking-tight text-cat [font-stretch:78%] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-3xl">
                    {domain.name}
                  </h3>
                  <p className="mt-2 text-sm leading-snug text-ink-muted">{domain.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {domain.categories.map((cat) => (
                      <li
                        key={cat.id}
                        className={`border px-2 py-0.5 text-xs font-bold ${
                          cat.status === "live"
                            ? "border-ink bg-brand text-ink"
                            : "border-line bg-bubble text-ink-muted"
                        }`}
                      >
                        {cat.name}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-5 inline-flex items-center gap-1.5 pt-2 text-sm font-bold underline decoration-2 underline-offset-4">
                    Explore {domain.categories.length} categories
                    <svg className="h-4 w-4 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path d="M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
