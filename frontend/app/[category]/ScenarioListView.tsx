"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import ScenarioCard from "@/components/ScenarioCard";
import { api, type ScenarioCard as Card } from "@/lib/api";
import { getProgress, isUnlocked } from "@/lib/progress";

export default function ScenarioListView() {
  const { category } = useParams<{ category: string }>();
  const [scenarios, setScenarios] = useState<Card[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.scenarios(category).then(setScenarios).catch((e) => setError(String(e)));
  }, [category]);

  const progress = scenarios ? getProgress() : {};
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition hover:text-primary">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
        Categories
      </Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink capitalize sm:text-4xl">
        {category.replace(/-/g, " ")}
      </h1>
      <p className="mt-1.5 text-sm text-ink-muted">Clear each level in order to unlock the next challenge.</p>
      {error && (
        <p className="mt-6 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {!scenarios && !error && <p className="mt-6 text-sm text-ink-subtle">Loading levels…</p>}
      {scenarios?.length === 0 && <p className="mt-6 text-sm text-ink-subtle">No scenarios yet.</p>}
      <div className="mt-6 space-y-3.5">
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
  );
}
