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
    <div>
      <Link href="/" className="text-sm text-gray-500">← Categories</Link>
      <h1 className="mt-2 text-3xl font-black capitalize">{category.replace(/-/g, " ")}</h1>
      {error && <p className="mt-6 text-red-600">{error}</p>}
      {scenarios?.length === 0 && <p className="mt-6 text-gray-500">No scenarios yet.</p>}
      <div className="mt-6 space-y-4">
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
