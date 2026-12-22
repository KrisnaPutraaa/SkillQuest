"use client";

import { useEffect, useState } from "react";
import CategoryCard from "@/components/CategoryCard";
import Notice from "@/components/Notice";
import Portrait from "@/components/Portrait";
import { api, type Category, type Scenario } from "@/lib/api";
import { loadLevels } from "@/lib/levels";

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

  const live = categories?.filter((c) => c.status === "live") ?? [];
  const upcoming = categories?.filter((c) => c.status !== "live") ?? [];
  const cast = live.flatMap((c) => levels[c.id] ?? []);

  return (
    <>
      <div className="overflow-hidden bg-brand">
        <div className="wrap pt-8 sm:pt-12">
          <h1 className="max-w-[22ch] text-[clamp(2.9rem,8vw,6.25rem)]">Everyone here wants something from you.</h1>
          <p className="mt-5 max-w-[46ch] text-lg leading-snug">
            Pick a person and chat with them. An AI plays their side, and you get a score for how well you held your ground.
          </p>
          {/* The whole cast, shoulder to shoulder */}
          <div aria-hidden="true" className="mt-8 flex h-[24vw] max-h-64 items-end justify-center sm:mt-6">
            {cast.map((s) => (
              <Portrait key={s.id} character={s.character} className="-mx-[1.6%] w-[21%] max-w-64 shrink-0" />
            ))}
          </div>
        </div>
      </div>

      <div className="wrap py-10 sm:py-14">
        {error && <Notice>Can&apos;t reach the backend: {error}</Notice>}
        {!categories && !error && <p className="text-ink-muted">Loading levels…</p>}
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
          {live.map((c) => (
            <CategoryCard key={c.id} category={c} levels={levels[c.id] ?? []} />
          ))}
        </div>
        {upcoming.length > 0 && (
          <p className="mt-12 border-t pt-5 text-ink-muted">
            Not playable yet: {upcoming.map((c) => c.name).join(", ")}.
          </p>
        )}
      </div>
    </>
  );
}
