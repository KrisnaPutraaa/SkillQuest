import Link from "next/link";
import type { ScenarioCard as Card } from "@/lib/api";

const DIFFICULTY_STYLES: Record<string, string> = {
  easy: "border-primary-line bg-primary-soft text-primary",
  medium: "border-accent-line bg-accent-soft text-accent",
  hard: "border-danger-line bg-danger-soft text-danger",
};

// Scenario list card: locked / unlocked / completed. Props kept unchanged.
export default function ScenarioCard({
  scenario,
  unlocked,
  bestScore,
  completed,
}: {
  scenario: Card;
  unlocked: boolean;
  bestScore?: number;
  completed?: boolean;
}) {
  const diffStyle = DIFFICULTY_STYLES[scenario.difficulty.toLowerCase()] ?? "border-line bg-surface-muted text-ink-muted";
  const body = (
    <div
      className={`group flex flex-col gap-3 rounded-2xl border p-5 transition sm:flex-row sm:items-center sm:justify-between ${
        unlocked
          ? "border-line bg-surface shadow-xs hover:border-primary-line hover:shadow-sm"
          : "border-line bg-surface-muted/60 opacity-70"
      }`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold ${
            completed
              ? "bg-primary text-white"
              : unlocked
              ? "border border-primary-line bg-primary-soft text-primary"
              : "border border-line bg-surface text-ink-subtle"
          }`}
        >
          {scenario.level}
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Level {scenario.level}</span>
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${diffStyle}`}>
              {scenario.difficulty}
            </span>
          </div>
          <h3 className="mt-1 text-lg font-bold text-ink">{scenario.title}</h3>
        </div>
      </div>

      <div className="flex items-center justify-end text-sm font-semibold">
        {!unlocked && (
          <span className="inline-flex items-center gap-1.5 text-ink-subtle">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 018 0v4" />
            </svg>
            Locked
          </span>
        )}
        {unlocked && completed && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-line bg-primary-soft px-3 py-1 font-mono text-xs text-primary">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6L9 17l-5-5" />
            </svg>
            Best {bestScore}/100
          </span>
        )}
        {unlocked && !completed && (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition group-hover:bg-primary-hover">
            Play
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </span>
        )}
      </div>
    </div>
  );
  return unlocked ? (
    <Link href={`/play/${scenario.id}`} className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      {body}
    </Link>
  ) : (
    body
  );
}
