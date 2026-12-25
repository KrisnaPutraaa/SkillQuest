"use client";

import { useEffect, useRef, useState } from "react";
import type { VoiceClip } from "@/lib/api";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// Simulated voice note bubble rendered below the opening message.
// Never sent to the AI backend; always includes a transcript fallback for accessibility & muted play.
export default function VoiceNote({ clip }: { clip: VoiceClip }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function toggleAudio() {
    const el = audioRef.current;
    if (!el || failed) {
      toggleSpeechPreview();
      return;
    }
    if (playing) {
      el.pause();
    } else {
      el.play().catch(() => {
        setFailed(true);
        setTranscriptOpen(true);
        setPlaying(false);
      });
    }
  }

  function toggleSpeechPreview() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(clip.transcript);
    utter.rate = 1.02;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utter);
  }

  function seek(e: React.ChangeEvent<HTMLInputElement>) {
    const el = audioRef.current;
    const next = Number(e.target.value);
    setCurrent(next);
    if (el && Number.isFinite(next)) el.currentTime = next;
  }

  const isActive = playing || speaking;
  const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div className="max-w-[85%] self-start border-2 border-ink bg-bubble px-3.5 py-3 sm:max-w-[72%]">
      <audio
        ref={audioRef}
        src={clip.src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onError={() => {
          setFailed(true);
          setTranscriptOpen(true);
          setPlaying(false);
        }}
      />

      <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
        <span className="truncate">{clip.label}</span>
        <span className="shrink-0 bg-cat px-1.5 py-0.5 text-white">Simulated audio</span>
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={toggleAudio}
          aria-label={isActive ? "Pause voice message" : "Play voice message"}
          className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-ink bg-ink text-paper transition hover:bg-brand hover:text-ink"
        >
          {isActive ? (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          ) : (
            <svg className="h-4 w-4 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          )}
        </button>

        {!failed ? (
          <div className="min-w-0 flex-1">
            <div className="relative flex items-center">
              <div className="h-2 w-full bg-paper border border-ink">
                <div className="h-full bg-cat transition-[width] duration-100" style={{ width: `${pct}%` }} />
              </div>
              <input
                type="range"
                aria-label="Voice message position"
                min={0}
                max={duration || 1}
                step={0.1}
                value={current}
                onChange={seek}
                disabled={duration <= 0}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
            <div className="mt-1 flex justify-between text-xs font-bold tabular-nums text-ink-muted">
              <span>{formatTime(current)}</span>
              <span>{duration > 0 ? formatTime(duration) : clip.duration ?? "0:12"}</span>
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1 text-xs leading-snug text-ink-muted">
            <p className="font-bold text-ink">
              {speaking ? "Playing browser voice preview…" : "Audio file not loaded — use preview or transcript"}
            </p>
            <p className="tabular-nums">{clip.duration ?? "Short clip"}</p>
          </div>
        )}
      </div>

      <details
        open={transcriptOpen}
        onToggle={(e) => setTranscriptOpen(e.currentTarget.open)}
        className="mt-2.5 border-t border-line pt-2 text-sm leading-snug"
      >
        <summary className="cursor-pointer font-bold underline underline-offset-4 hover:decoration-2">
          {failed ? "Transcript" : "Show transcript"}
        </summary>
        <p className="mt-1.5 italic text-ink">&ldquo;{clip.transcript}&rdquo;</p>
      </details>
    </div>
  );
}
