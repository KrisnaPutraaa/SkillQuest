"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ChatBox from "@/components/ChatBox";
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
    api.scenario(scenarioId)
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

  if (error && !scenario) return <p className="text-red-600">{error}</p>;
  if (!scenario) return <p className="text-gray-400">Loading…</p>;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-black">{scenario.title}</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr_1fr]">
        <MissionCard scenario={scenario} meter={meter} />
        <ChatBox
          messages={messages}
          characterName={scenario.character.name}
          onSend={send}
          onEnd={() => finish(messages)}
          busy={busy}
          disabled={status !== "ongoing"}
        />
        <PlaybookChecklist scenario={scenario} hits={hits} />
      </div>
    </div>
  );
}
