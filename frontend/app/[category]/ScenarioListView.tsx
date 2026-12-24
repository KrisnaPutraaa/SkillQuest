"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Notice from "@/components/Notice";
import ScenarioCard from "@/components/ScenarioCard";
import { api, errorText, type Category, type Scenario } from "@/lib/api";
import { loadLevels } from "@/lib/levels";
import { getProgress, isUnlocked } from "@/lib/progress";

export default function ScenarioListView() {
  const { category } = useParams<{ category: string }>();
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null);
  const [meta, setMeta] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadLevels(category), api.categories().catch(() => [])])
      .then(([list, cats]) => {
        if (!active) return;
        setScenarios(list);
        setMeta(cats.find((c) => c.id === category) ?? null);
      })
      .catch((e) => {
        if (active) setError(errorText(e));
      });
    return () => {
      active = false;
    };
  }, [category]);

  const progress = scenarios ? getProgress() : {};
  const backHref = meta?.domain ? `/domain/${meta.domain}` : "/";
  const backLabel = meta?.domain_name ? meta.domain_name : "All domains";

  return (
    <div data-category={category} className="wrap py-8 sm:py-12">
      <Link href={backHref} className="underline underline-offset-4 hover:decoration-2">
        &larr; {backLabel}
      </Link>
      <h1 className="mt-4 text-5xl text-cat capitalize sm:text-7xl">{meta?.name ?? category.replace(/-/g, " ")}</h1>
      <p className="mt-3 text-lg">Each person is harder to handle than the last. Beat one to meet the next.</p>
      <div className="mt-8">
        {error && <Notice>{error}</Notice>}
        {!scenarios && !error && <p className="text-ink-muted">Loading levels…</p>}
        {scenarios?.length === 0 && <p>No levels here yet.</p>}
        <div className="grid gap-6 sm:grid-cols-3">
          {scenarios?.map((s) => (
            <ScenarioCard
              key={s.id}
              scenario={s}
              unlocked={isUnlocked(s.level, scenarios)}
              bestScore={progress[s.id]?.bestScore}
              completed={progress[s.id]?.completed}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
