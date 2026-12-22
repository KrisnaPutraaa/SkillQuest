"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Notice from "@/components/Notice";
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
      <div className="wrap py-10">
        <Notice>
          {error}{" "}
          <Link href={`/play/${scenarioId}`} className="font-bold underline underline-offset-4">
            Play this level
          </Link>
        </Notice>
      </div>
    );
  }
  if (!scenario || !result) return <p className="wrap py-10 text-ink-muted">Going over your chat…</p>;

  return (
    <div data-category={scenario.category_id}>
      <ResultCard result={result} scenario={scenario} />
      <div className="wrap flex flex-wrap items-center gap-3 pb-14">
        {next && result.result === "win" && (
          <Link href={`/play/${next.id}`} className="btn btn-solid">
            Next: {next.title}
          </Link>
        )}
        <Link href={`/play/${scenarioId}`} className="btn">
          Play again
        </Link>
        <Link href={`/${scenario.category_id}`} className="px-2 py-3 underline underline-offset-4 hover:decoration-2">
          All levels
        </Link>
      </div>
    </div>
  );
}
