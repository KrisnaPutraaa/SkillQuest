"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { ChatMessage, Sms } from "@/lib/api";
import SmsNotice from "./SmsNotice";

// Middle column of the Game screen. Pure UI: the page owns the state and the API calls.
export default function ChatBox({
  messages,
  characterName,
  sms,
  onSend,
  onEnd,
  busy,
  disabled,
  maxTurns,
}: {
  messages: ChatMessage[];
  characterName: string;
  sms?: Sms; // shown right after the opening message
  onSend: (text: string) => void;
  onEnd: () => void;
  busy: boolean;
  disabled: boolean;
  maxTurns: number;
}) {
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const turnsLeft = Math.max(0, maxTurns - messages.filter((m) => m.role === "player").length);

  useEffect(() => {
    // Scroll the log only, so the page itself never jumps.
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, busy]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy || disabled) return;
    onSend(t);
    setText("");
  }

  return (
    <section className="flex h-[calc(100dvh-13rem)] min-h-[22rem] min-w-0 flex-col lg:h-auto lg:min-h-0">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-2 sm:px-6">
        <p className="min-w-0 text-ink-muted">
          <b className="text-ink">{characterName}</b>{" "}
          <span className="tabular-nums">
            {disabled ? "chat over" : `${turnsLeft} ${turnsLeft === 1 ? "message" : "messages"} left`}
          </span>
        </p>
        <button type="button" onClick={onEnd} className="min-h-11 shrink-0 font-bold underline underline-offset-4 hover:decoration-2">
          End chat
        </button>
      </div>

      <div ref={log} role="log" className="flex flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
        {/* mt-auto keeps a short chat next to the input, like a real messenger */}
        <div className="mt-auto flex flex-col gap-2.5">
          {messages.map((m, i) => (
            <Fragment key={i}>
              <p
                className={`max-w-[85%] px-3.5 py-2.5 leading-snug [overflow-wrap:anywhere] whitespace-pre-wrap sm:max-w-[70%] ${
                  m.role === "player"
                    ? "self-end rounded-[14px_14px_0_14px] bg-ink text-white"
                    : "self-start rounded-[14px_14px_14px_0] bg-bubble"
                }`}
              >
                <span className="sr-only">{m.role === "player" ? "You: " : `${characterName}: `}</span>
                {m.text}
              </p>
              {i === 0 && sms && <SmsNotice sms={sms} />}
            </Fragment>
          ))}
          {busy && <p className="text-sm text-ink-muted">{characterName} is typing…</p>}
        </div>
      </div>

      <form onSubmit={submit} className="flex gap-2 border-t px-4 py-3 sm:px-6">
        <input
          aria-label="Your reply"
          className="min-h-11 min-w-0 flex-1 border-2 border-ink bg-paper px-3 text-base placeholder:text-ink-muted focus-visible:outline-offset-0 focus-visible:outline-brand disabled:border-line"
          placeholder={disabled ? "This chat is over" : `Reply to ${characterName}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
        />
        <button className="btn btn-solid disabled:cursor-not-allowed disabled:opacity-40" disabled={busy || disabled || !text.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
