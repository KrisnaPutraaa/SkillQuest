"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ChatBox from "@/components/ChatBox";
import MissionCard from "@/components/MissionCard";
import Notice from "@/components/Notice";
import PlaybookChecklist from "@/components/PlaybookChecklist";
import { api, errorText, type ChatMessage, type GameStatus, type Scenario } from "@/lib/api";
import { getProgress, saveTranscript } from "@/lib/progress";

const END_MESSAGE: Record<Exclude<GameStatus, "ongoing">, string> = {
  win: "You wrapped this one up. Ready for your score?",
  lose: "That triggered a loss. See what happened and how to recover.",
  ended: "Out of messages. Let the judge score how you did.",
};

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
  const [focusHint, setFocusHint] = useState<string | undefined>(undefined);

  useEffect(() => {
    api
      .scenario(scenarioId)
      .then((s) => {
        setScenario(s);
        setMessages([{ role: "character", text: s.opening_message }]);
        const lastMissed = getProgress()[scenarioId]?.lastMissed ?? [];
        const missedNames = lastMissed
          .map((id) => s.checklist.find((c) => c.concept_id === id)?.name)
          .filter((name): name is string => Boolean(name));
        if (missedNames.length > 0) {
          setFocusHint(missedNames.slice(0, 2).join(", "));
        }
      })
      .catch((e) => setError(errorText(e)));
  }, [scenarioId]);

  function finish(history: ChatMessage[]) {
    saveTranscript(scenarioId, history);
    router.push(`/result/${scenarioId}`);
  }

  async function send(text: string): Promise<boolean> {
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
      return true;
    } catch (e) {
      setError(errorText(e));
      setMessages(history); // let the player retry
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (error && !scenario) {
    return (
      <div className="wrap py-10">
        <Notice>{error}</Notice>
      </div>
    );
  }
  if (!scenario) return <p className="wrap py-10 text-ink-muted">Loading level…</p>;

  return (
    // 3.5rem is the site header. On desktop the three columns fill the rest of the window.
    <div
      data-category={scenario.category_id}
      className="lg:grid lg:h-[calc(100dvh-3.5rem)] lg:min-h-[32rem] lg:grid-cols-[19rem_minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)]"
    >
      <MissionCard scenario={scenario} meter={meter} focusHint={focusHint} />

      <div className="flex min-h-0 min-w-0 flex-col">
        {error && <Notice>Your message wasn&apos;t sent. {error}</Notice>}
        <details className="border-b px-4 py-3 leading-snug lg:hidden">
          <summary className="cursor-pointer font-bold">What&apos;s going on?</summary>
          <p className="mt-2">
            <b>{scenario.character.name}.</b> {scenario.character.role}
          </p>
          <p className="mt-2">{scenario.mission.situation}</p>
          <p className="mt-2 font-bold">{scenario.mission.objective}</p>
          {focusHint && (
            <p className="mt-2 border-t pt-2 text-sm">
              <span className="font-bold">Focus from last run:</span> {focusHint}
            </p>
          )}
        </details>
        {/* On phones 13rem is everything above the chat, so the reply box and the score bar stay on screen */}
        <div className="flex h-[calc(100dvh-13rem)] min-h-[22rem] flex-col lg:h-auto lg:min-h-0 lg:flex-1">
          <ChatBox
            key={scenario.id}
            messages={messages}
            characterName={scenario.character.name}
            sms={scenario.sms}
            voiceClip={scenario.voice_clip}
            videoClip={scenario.video_clip}
            onSend={send}
            onEnd={() => finish(messages)}
            busy={busy}
            disabled={status !== "ongoing"}
            maxTurns={scenario.max_turns}
          />
          {status !== "ongoing" && (
            <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink bg-brand px-4 py-3 sm:px-6">
              <p className="font-bold leading-snug">{END_MESSAGE[status]}</p>
              <button type="button" onClick={() => finish(messages)} className="btn btn-solid shrink-0">
                See your score
              </button>
            </div>
          )}
        </div>
      </div>

      <aside className="border-t p-4 sm:p-6 lg:overflow-y-auto lg:border-t-0 lg:border-l">
        <PlaybookChecklist scenario={scenario} hits={hits} />
      </aside>
    </div>
  );
}
