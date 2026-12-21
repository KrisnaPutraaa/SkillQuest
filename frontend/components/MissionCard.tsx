"use client";

import { useState } from "react";
import type { Scenario } from "@/lib/api";
import Meter from "./Meter";

function initials(name: string) {
  return name
    .replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.)\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

// Left column of the Game screen.
export default function MissionCard({ scenario, meter }: { scenario: Scenario; meter: number }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = scenario.character.avatar;

  return (
    <aside className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-xs">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Mission</p>
        <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">{scenario.mission.objective}</p>
      </div>

      <div className="border-t border-line pt-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">Situation</p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{scenario.mission.situation}</p>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-3">
        {avatarSrc && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarSrc}
            alt={scenario.character.name}
            onError={() => setImgFailed(true)}
            className="h-11 w-11 shrink-0 rounded-full border border-line-strong object-cover bg-surface"
          />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-accent-line bg-accent-soft text-xs font-bold text-accent">
            {initials(scenario.character.name)}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink">{scenario.character.name}</p>
          <p className="text-xs leading-snug text-ink-muted">{scenario.character.role}</p>
        </div>
      </div>

      <Meter label={scenario.meter_label} value={meter} />
    </aside>
  );
}
