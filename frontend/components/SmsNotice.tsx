"use client";

import { useState } from "react";
import type { Sms } from "@/lib/api";

function renderSmsText(text: string) {
  const match = text.match(/\b\d{6}\b/);
  if (!match || match.index === undefined) return text;
  const before = text.slice(0, match.index);
  const code = match[0];
  const after = text.slice(match.index + code.length);
  return (
    <>
      {before}
      <strong className="bg-brand px-1.5 py-0.5 font-extrabold tracking-widest tabular-nums text-ink">
        {code}
      </strong>
      {after}
    </>
  );
}

// A text message that slides in and stays pinned at the top of the chat panel.
// It is not part of the conversation: the character never sees it, and it is never sent to the AI.
export default function SmsNotice({ sms }: { sms: Sms }) {
  const [expanded, setExpanded] = useState(false);
  const codeMatch = sms.text.match(/\b\d{6}\b/);

  return (
    <div
      role="status"
      aria-live="polite"
      className="sms-slide-in z-10 border-b-2 border-ink bg-paper px-4 py-2.5 leading-snug shadow-[0_3px_0_0_rgba(23,19,14,0.08)] sm:px-6"
    >
      {/* Mobile compact header with expand toggle so the pinned SMS never crowds the keyboard */}
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <p className="min-w-0 truncate text-sm font-bold">
          <span className="mr-1.5 inline-block bg-brand px-1.5 py-0.5 text-[11px] uppercase tracking-wide text-ink">
            SMS
          </span>
          {sms.from}
          {codeMatch && (
            <span className="ml-1.5 bg-bubble px-1.5 py-0.5 font-extrabold tracking-widest tabular-nums">
              {codeMatch[0]}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="shrink-0 text-xs font-bold underline underline-offset-4"
        >
          {expanded ? "Hide" : "Read"}
        </button>
      </div>
      {expanded && (
        <p className="mt-1.5 text-sm [overflow-wrap:anywhere] sm:hidden">{renderSmsText(sms.text)}</p>
      )}

      {/* Tablet / desktop pinned full banner */}
      <div className="hidden sm:flex sm:items-start sm:gap-3">
        <span className="mt-0.5 shrink-0 bg-brand px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-ink">
          New SMS
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-bold">From {sms.from}</p>
          <p className="mt-0.5 [overflow-wrap:anywhere]">{renderSmsText(sms.text)}</p>
        </div>
      </div>
    </div>
  );
}
