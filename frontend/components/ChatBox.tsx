"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/api";

// Middle column of the Game screen. Pure UI: the page owns the state and the API calls.
export default function ChatBox({
  messages, characterName, onSend, onEnd, busy, disabled,
}: {
  messages: ChatMessage[];
  characterName: string;
  onSend: (text: string) => void;
  onEnd: () => void;
  busy: boolean;
  disabled: boolean;
}) {
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy || disabled) return;
    onSend(t);
    setText("");
  }

  return (
    <section className="flex h-[70vh] flex-col rounded-2xl border bg-white">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "player" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${m.role === "player" ? "bg-blue-600 text-white" : "bg-gray-100"}`}>
              {m.role === "character" && <p className="text-xs font-semibold text-gray-500">{characterName}</p>}
              {m.text}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-gray-400">{characterName} is typing…</p>}
        <div ref={bottom} />
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t p-3">
        <input
          className="flex-1 rounded-lg border px-3 py-2 text-sm"
          placeholder={disabled ? "Conversation over" : "Type your reply…"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
        />
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={busy || disabled}>
          Send
        </button>
        <button type="button" onClick={onEnd} className="rounded-lg border px-3 py-2 text-sm">
          End conversation
        </button>
      </form>
    </section>
  );
}
