"use client";

import { useEffect, useState } from "react";
import CategoryCard from "@/components/CategoryCard";
import { api, type Category } from "@/lib/api";
import { getProgress } from "@/lib/progress";

export default function HomeView() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [progressLabels, setProgressLabels] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .categories()
      .then(async (cats) => {
        if (!active) return;
        setCategories(cats);

        const saved = getProgress();
        const liveCats = cats.filter((c) => c.status === "live");
        const entries = await Promise.all(
          liveCats.map(async (cat) => {
            try {
              const list = await api.scenarios(cat.id);
              if (list.length === 0) return [cat.id, "Coming soon"] as const;
              const cleared = list.filter((s) => saved[s.id]?.completed).length;
              return [cat.id, `${cleared}/${list.length} cleared`] as const;
            } catch {
              return [cat.id, ""] as const;
            }
          })
        );
        if (!active) return;
        setProgressLabels(Object.fromEntries(entries.filter(([, label]) => label)));
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-primary-line bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          Interactive skill trainer
        </p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Practice real life before it happens.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">
          Chat with an AI character, apply the playbook in real time, and get scored on what worked and what you missed.
        </p>
      </div>
      {error && (
        <p className="mt-6 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          Can&apos;t reach the backend: {error}
        </p>
      )}
      {!categories && !error && <p className="mt-8 text-sm text-ink-subtle">Loading categories…</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories?.map((c) => (
          <CategoryCard key={c.id} category={c} progress={progressLabels[c.id]} />
        ))}
      </div>
    </div>
  );
}
