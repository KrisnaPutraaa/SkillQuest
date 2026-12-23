"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Notice from "@/components/Notice";
import ResultCard from "@/components/ResultCard";
import { api, type ChatMessage, type EvaluateResponse, type Scenario, type ScenarioCard } from "@/lib/api";
import { loadCachedResult, loadTranscript, saveCachedResult, saveResult } from "@/lib/progress";

export default function ResultView() {
  const { scenario: scenarioId } = useParams<{ scenario: string }>();
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [result, setResult] = useState<EvaluateResponse | null>(null);
  const [next, setNext] = useState<ScenarioCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false); // scoring failed, but the chat is saved: offer another try
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const savedHistory = loadTranscript<ChatMessage[]>(scenarioId);
      if (!savedHistory) {
        if (active) setError("No game found. Play the scenario first.");
        return;
      }
      if (active) setHistory(savedHistory);
      try {
        const s = await api.scenario(scenarioId);
        if (!active) return;
        setScenario(s);

        let r = loadCachedResult<EvaluateResponse>(scenarioId, savedHistory);
        if (!r) {
          r = await api.evaluate(scenarioId, savedHistory);
          saveCachedResult(scenarioId, savedHistory, r);
        }
        if (!active) return;
        saveResult(scenarioId, r.score, r.result === "win", r.missed);
        setResult(r);

        const list = await api.scenarios(s.category_id).catch(() => []); // no "Next" button is better than no result
        if (active) setNext(list.find((x) => x.level === s.level + 1) ?? null);
      } catch (e) {
        console.error(e);
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [scenarioId, attempt]);

  function retry() {
    setFailed(false);
    setAttempt((n) => n + 1);
  }

  if (failed) {
    return (
      <div className="wrap py-10">
        <Notice>We couldn&apos;t get your score just now. Your chat is saved, so you can ask again in a moment.</Notice>
        <button type="button" onClick={retry} className="btn btn-solid mt-6">
          Try again
        </button>
      </div>
    );
  }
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

  const firstMissedName =
    result.missed.length > 0
      ? scenario.checklist.find((c) => c.concept_id === result.missed[0])?.name
      : undefined;

  return (
    <div data-category={scenario.category_id}>
      <ResultCard result={result} scenario={scenario} history={history} />
      <div className="wrap pb-14">
        {result.result === "win" && result.score < 100 && firstMissedName && (
          <p className="mb-4 text-sm text-ink-muted">
            Want 100? Try again and use <b className="text-ink">{firstMissedName}</b>.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {next && result.result === "win" && (
            <Link href={`/play/${next.id}`} className="btn btn-solid">
              Next: {next.title}
            </Link>
          )}
          <Link href={`/play/${scenarioId}`} className={next && result.result === "win" ? "btn" : "btn btn-solid"}>
            Play again
          </Link>
          <Link href={`/${scenario.category_id}`} className="px-2 py-3 underline underline-offset-4 hover:decoration-2">
            All levels
          </Link>
        </div>
      </div>
    </div>
  );
}
