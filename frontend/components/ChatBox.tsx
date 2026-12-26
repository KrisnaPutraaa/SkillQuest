"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { ChatMessage, Sms, VideoClip, VoiceClip } from "@/lib/api";
import { hasVisibleText, MAX_MESSAGE_LENGTH } from "@/lib/text";
import SmsNotice from "./SmsNotice";
import VideoClipCard from "./VideoClipCard";
import VoiceNote from "./VoiceNote";

function isSmsTriggered(messages: ChatMessage[], sms?: Sms): boolean {
  if (!sms) return false;
  if (!sms.trigger_pattern) return true;
  let re: RegExp | null = null;
  try {
    re = new RegExp(sms.trigger_pattern, "i");
  } catch {
    re = null;
  }
  const characterFollowUps = messages.filter((m, i) => i > 0 && m.role === "character");
  if (re && characterFollowUps.some((m) => re.test(m.text))) return true;
  // Safety fallback: show after 2 character replies so indirect phrasing never hides the OTP moment.
  return characterFollowUps.length >= 2;
}

// Middle column of the Game screen. Pure UI: the page owns the state and the API calls.
export default function ChatBox({
  messages,
  characterName,
  sms,
  voiceClip,
  videoClip,
  onSend,
  onEnd,
  busy,
  disabled,
  maxTurns,
}: {
  messages: ChatMessage[];
  characterName: string;
  sms?: Sms; // slides in and stays pinned on top when triggered; never sent to the AI
  voiceClip?: VoiceClip; // shown right after the opening message; never sent to the AI
  videoClip?: VideoClip; // shown right after the opening message; never sent to the AI
  onSend: (text: string) => Promise<boolean>; // false = not sent, so the text goes back in the input
  onEnd: () => void;
  busy: boolean;
  disabled: boolean;
  maxTurns: number;
}) {
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const turnsLeft = Math.max(0, maxTurns - messages.filter((m) => m.role === "player").length);
  const showSms = isSmsTriggered(messages, sms);

  const length = text.trim().length;
  const tooLong = length > MAX_MESSAGE_LENGTH;
  const canSend = !busy && !disabled && !tooLong && hasVisibleText(text);

  useEffect(() => {
    // Scroll the log only, so the page itself never jumps. A new chat stays at the top: a clip can push the opening
    // message out of view on phones.
    if (messages.length > 1) log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, busy]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    const t = text.trim();
    setText("");
    if (!(await onSend(t))) setText((now) => now || t);
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col">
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

      {/* Pinned top slot: slides in once triggered and stays visible as the chat scrolls */}
      <div className="relative overflow-hidden">
        {sms && showSms && <SmsNotice sms={sms} />}
      </div>

      <div ref={log} role="log" className="flex flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
        {/* mt-auto keeps a short chat next to the input, like a real messenger */}
        <div className="mt-auto flex flex-col gap-2.5">
          {messages.map((m, i) => (
            <Fragment key={i}>
              <p
                dir="auto"
                className={`max-w-[85%] px-3.5 py-2.5 leading-snug [overflow-wrap:anywhere] whitespace-pre-wrap sm:max-w-[70%] ${
                  m.role === "player"
                    ? "self-end rounded-[14px_14px_0_14px] bg-ink text-white"
                    : "self-start rounded-[14px_14px_14px_0] bg-bubble"
                }`}
              >
                <span className="sr-only">{m.role === "player" ? "You: " : `${characterName}: `}</span>
                {m.text}
              </p>
              {i === 0 && videoClip && <VideoClipCard clip={videoClip} />}
              {i === 0 && !videoClip && voiceClip && <VoiceNote clip={voiceClip} />}
            </Fragment>
          ))}
          {busy && <p className="text-sm text-ink-muted">{characterName} is typing…</p>}
        </div>
      </div>

      {tooLong && (
        <p id="too-long" role="alert" className="border-t px-4 pt-3 text-sm font-bold sm:px-6">
          That&apos;s too long to send. The limit is {MAX_MESSAGE_LENGTH.toLocaleString("en")} characters (now{" "}
          {length.toLocaleString("en")}).
        </p>
      )}
      <form onSubmit={submit} className="sticky bottom-0 flex gap-2 border-t bg-paper px-4 py-3 sm:px-6">
        <input
          dir="auto"
          aria-label="Your reply"
          aria-invalid={tooLong}
          aria-describedby={tooLong ? "too-long" : undefined}
          className="min-h-11 min-w-0 flex-1 border-2 border-ink bg-paper px-3 text-base placeholder:text-ink-muted focus-visible:outline-offset-0 focus-visible:outline-brand disabled:border-line"
          placeholder={disabled ? "This chat is over" : `Reply to ${characterName}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
        />
        <button className="btn btn-solid disabled:cursor-not-allowed disabled:opacity-40" disabled={!canSend}>
          Send
        </button>
      </form>
    </section>
  );
}
