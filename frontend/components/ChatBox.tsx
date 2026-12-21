"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/api";

// Middle column of the Game screen. Pure UI: the page owns the state and the API calls.
export default function ChatBox({
  messages,
  characterName,
  onSend,
  onEnd,
  busy,
  disabled,
  maxTurns,
}: {
  messages: ChatMessage[];
  characterName: string;
  onSend: (text: string) => void;
  onEnd: () => void;
  busy: boolean;
  disabled: boolean;
  maxTurns?: number;
}) {
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const playerTurns = messages.filter((m) => m.role === "player").length;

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
    <section className="flex h-[62vh] min-h-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs sm:h-[66vh] lg:h-[70vh]">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-canvas/70 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${disabled ? "bg-ink-subtle" : "bg-primary"}`} />
          <span className="truncate text-sm font-bold text-ink">{characterName}</span>
          {maxTurns ? (
            <span className="shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted tabular-nums">
              Turn {Math.min(playerTurns, maxTurns)}/{maxTurns}
            </span>
          ) : (
            <span className="truncate text-xs text-ink-subtle">{disabled ? "Ended" : "Active chat"}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onEnd}
          className="shrink-0 rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold text-ink-muted transition hover:border-danger-line hover:bg-danger-soft hover:text-danger"
        >
          End chat
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => {
          const isPlayer = m.role === "player";
          return (
            <div key={i} className={`flex ${isPlayer ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                  isPlayer
                    ? "rounded-br-md bg-primary text-white shadow-xs"
                    : "rounded-bl-md border border-line bg-surface-muted text-ink"
                }`}
              >
                {!isPlayer && (
                  <p className="mb-0.5 text-[11px] font-bold uppercase tracking-wide text-accent">
                    {characterName}
                  </p>
                )}
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
            </div>
          );
        })}

        {busy && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-surface-muted px-4 py-2.5 text-xs font-medium text-ink-subtle">
              <span>{characterName} is typing</span>
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-ink-subtle" />
            </div>
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-line bg-canvas/70 p-3">
        <input
          className="min-w-0 flex-1 rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:bg-surface-muted disabled:text-ink-subtle"
          placeholder={disabled ? "Conversation over" : "Type your reply…"}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
        />
        <button
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          disabled={busy || disabled || !text.trim()}
        >
          <span>Send</span>
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 2L11 13" />
            <path d="M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>
      </form>
    </section>
  );
}
