"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import ResultCard from "@/components/ResultCard";
import { api, type ChatMessage, type EvaluateResponse, type Scenario, type ScenarioCard } from "@/lib/api";
import { loadTranscript, saveResult } from "@/lib/progress";

export default function ResultView() {
  const { scenario: scenarioId } = useParams<{ scenario: string }>();
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [result, setResult] = useState<EvaluateResponse | null>(null);
  const [next, setNext] = useState<ScenarioCard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const history = loadTranscript<ChatMessage[]>(scenarioId);
      if (!history) {
        setError("No game found. Play the scenario first.");
        return;
      }
      try {
        const s = await api.scenario(scenarioId);
        setScenario(s);
        const r = await api.evaluate(scenarioId, history);
        saveResult(scenarioId, r.score, r.result === "win");
        setResult(r);
        const list = await api.scenarios(s.category_id);
        setNext(list.find((x) => x.level === s.level + 1) ?? null);
      } catch (e) {
        setError(String(e));
      }
    })();
  }, [scenarioId]);

  if (error) {
    return (
      <p className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
        {error}{" "}
        <Link href={`/play/${scenarioId}`} className="font-semibold underline">
          Play
        </Link>
      </p>
    );
  }
  if (!scenario || !result) return <p className="text-sm text-ink-subtle">Scoring your conversation…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
          Level {scenario.level} · {scenario.difficulty}
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {scenario.title}: Result
        </h1>
      </div>
      <ResultCard result={result} scenario={scenario} />
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href={`/play/${scenarioId}`}
          className="rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-primary-line hover:bg-primary-soft hover:text-primary"
        >
          Retry
        </Link>
        {next && result.result === "win" && (
          <Link
            href={`/play/${next.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Next level
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </Link>
        )}
        <Link
          href={`/${scenario.category_id}`}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink-muted transition hover:text-ink"
        >
          All levels
        </Link>
      </div>
    </div>
  );
}
