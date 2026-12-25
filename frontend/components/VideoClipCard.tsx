"use client";

import { useState } from "react";
import type { VideoClip } from "@/lib/api";

// Simulated video clip bubble rendered below the opening message.
// Never sent to the AI backend; always clearly labeled and backed by a transcript fallback.
export default function VideoClipCard({ clip }: { clip: VideoClip }) {
  const [failed, setFailed] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  return (
    <div className="w-full max-w-md self-start border-2 border-ink bg-bubble px-3 py-3">
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
        <span className="truncate">{clip.label}</span>
        <span className="shrink-0 bg-cat px-1.5 py-0.5 text-white">Simulated video</span>
      </div>

      {!failed ? (
        <div className="overflow-hidden border-2 border-ink bg-ink">
          <video
            src={clip.src}
            poster={clip.poster}
            controls
            playsInline
            preload="metadata"
            onError={() => {
              setFailed(true);
              setTranscriptOpen(true);
            }}
            className="block aspect-video w-full object-cover"
          />
        </div>
      ) : (
        <p className="border-2 border-ink bg-paper px-3 py-2 text-xs font-bold text-ink">
          Video unavailable — read the transcript below.
        </p>
      )}

      <details
        open={transcriptOpen}
        onToggle={(e) => setTranscriptOpen(e.currentTarget.open)}
        className="mt-2.5 border-t border-line pt-2 text-sm leading-snug"
      >
        <summary className="cursor-pointer font-bold underline underline-offset-4 hover:decoration-2">
          {failed ? "Transcript" : "Show transcript"}
          {clip.duration && !failed && (
            <span className="ml-2 text-xs font-normal text-ink-muted tabular-nums">({clip.duration})</span>
          )}
        </summary>
        <p className="mt-1.5 italic text-ink">&ldquo;{clip.transcript}&rdquo;</p>
      </details>
    </div>
  );
}
