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

  if (error) return <p className="text-red-600">{error} <Link href={`/play/${scenarioId}`} className="underline">Play</Link></p>;
  if (!scenario || !result) return <p className="text-gray-400">Scoring your conversation…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-black">{scenario.title}: result</h1>
      <ResultCard result={result} scenario={scenario} />
      <div className="mt-6 flex gap-3">
        <Link href={`/play/${scenarioId}`} className="rounded-lg border px-4 py-2 font-semibold">Retry</Link>
        {next && result.result === "win" && (
          <Link href={`/play/${next.id}`} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">Next level ▶</Link>
        )}
        <Link href={`/${scenario.category_id}`} className="rounded-lg px-4 py-2 text-gray-600">All levels</Link>
      </div>
    </div>
  );
}
