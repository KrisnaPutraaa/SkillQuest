"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ChatBox from "@/components/ChatBox";
import Meter from "@/components/Meter";
import MissionCard from "@/components/MissionCard";
import PlaybookChecklist from "@/components/PlaybookChecklist";
import { api, type ChatMessage, type GameStatus, type Scenario } from "@/lib/api";
import { saveTranscript } from "@/lib/progress";

export default function GameView() {
  const { scenario: scenarioId } = useParams<{ scenario: string }>();
  const router = useRouter();
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [meter, setMeter] = useState(50);
  const [hits, setHits] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<GameStatus>("ongoing");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .scenario(scenarioId)
      .then((s) => {
        setScenario(s);
        setMessages([{ role: "character", text: s.opening_message }]);
      })
      .catch((e) => setError(String(e)));
  }, [scenarioId]);

  function finish(history: ChatMessage[]) {
    saveTranscript(scenarioId, history);
    router.push(`/result/${scenarioId}`);
  }

  async function send(text: string) {
    const history = messages;
    const withPlayer: ChatMessage[] = [...history, { role: "player", text }];
    setMessages(withPlayer);
    setBusy(true);
    setError(null);
    try {
      const res = await api.chat(scenarioId, history, text, [...hits]);
      const next: ChatMessage[] = [...withPlayer, { role: "character", text: res.reply }];
      setMessages(next);
      setMeter(res.meter);
      setHits((prev) => new Set([...prev, ...res.checklist_hit]));
      setStatus(res.status);
      if (res.status !== "ongoing") setTimeout(() => finish(next), 1500);
    } catch (e) {
      setError(String(e));
      setMessages(history); // let the player retry
    } finally {
      setBusy(false);
    }
  }

  if (error && !scenario) {
    return (
      <p className="rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
        {error}
      </p>
    );
  }
  if (!scenario) return <p className="text-sm text-ink-subtle">Loading scenario…</p>;

  const doneCount = scenario.checklist.filter((c) => hits.has(c.concept_id)).length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            Level {scenario.level} · {scenario.difficulty}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{scenario.title}</h1>
        </div>
      </div>

      {error && (
        <p className="mb-3 rounded-xl border border-danger-line bg-danger-soft px-4 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}

      {/* Desktop: 3-column layout */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_2fr_1fr] lg:items-start lg:gap-4">
        <MissionCard scenario={scenario} meter={meter} />
        <ChatBox
          messages={messages}
          characterName={scenario.character.name}
          onSend={send}
          onEnd={() => finish(messages)}
          busy={busy}
          disabled={status !== "ongoing"}
          maxTurns={scenario.max_turns}
        />
        <PlaybookChecklist scenario={scenario} hits={hits} />
      </div>

      {/* Mobile / tablet: compact meter + chat first, collapsible mission & playbook */}
      <div className="space-y-3 lg:hidden">
        <Meter label={scenario.meter_label} value={meter} />

        <ChatBox
          messages={messages}
          characterName={scenario.character.name}
          onSend={send}
          onEnd={() => finish(messages)}
          busy={busy}
          disabled={status !== "ongoing"}
          maxTurns={scenario.max_turns}
        />

        <details className="group rounded-2xl border border-line bg-surface shadow-xs">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
            <span>Mission &amp; character</span>
            <svg className="h-4 w-4 text-ink-subtle transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>
          <div className="border-t border-line p-2">
            <MissionCard scenario={scenario} meter={meter} />
          </div>
        </details>

        <details className="group rounded-2xl border border-line bg-surface shadow-xs">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
            <span>
              Playbook checklist{" "}
              <span className="ml-1 font-mono text-xs font-semibold text-primary">
                {doneCount}/{scenario.checklist.length}
              </span>
            </span>
            <svg className="h-4 w-4 text-ink-subtle transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>
          <div className="border-t border-line p-2">
            <PlaybookChecklist scenario={scenario} hits={hits} />
          </div>
        </details>
      </div>
    </div>
  );
}
