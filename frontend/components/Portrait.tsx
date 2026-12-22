"use client";

import { useState } from "react";
import type { Scenario } from "@/lib/api";

// Cut-out character art. Falls back to the first letter of the name if the image is missing.
export default function Portrait({ character, className = "" }: { character: Scenario["character"]; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!character.avatar || failed) {
    const letter = character.name.replace(/^(Mr|Ms|Mrs|Dr)\.\s*/i, "")[0]?.toUpperCase();
    return (
      <span aria-hidden="true" className={`flex aspect-square items-center justify-center text-4xl font-extrabold ${className}`}>
        {letter}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={character.avatar} alt="" onError={() => setFailed(true)} className={`aspect-square object-cover object-bottom ${className}`} />
  );
}
