"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Notice from "@/components/Notice";
import ScenarioCard from "@/components/ScenarioCard";
import type { Scenario } from "@/lib/api";
import { loadLevels } from "@/lib/levels";
import { getProgress, isUnlocked } from "@/lib/progress";

export default function ScenarioListView() {
  const { category } = useParams<{ category: string }>();
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadLevels(category).then(setScenarios).catch((e) => setError(String(e)));
  }, [category]);

  const progress = scenarios ? getProgress() : {};
  return (
    <div data-category={category} className="wrap py-8 sm:py-12">
      <Link href="/" className="underline underline-offset-4 hover:decoration-2">
        All categories
      </Link>
      <h1 className="mt-4 text-5xl text-cat capitalize sm:text-7xl">{category.replace(/-/g, " ")}</h1>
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
