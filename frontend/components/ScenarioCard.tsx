import Link from "next/link";
import type { Scenario } from "@/lib/api";
import Portrait from "./Portrait";

// One level on the category screen: big portrait, who they are, and whether you can play it.
export default function ScenarioCard({
  scenario,
  unlocked,
  bestScore,
  completed,
}: {
  scenario: Scenario;
  unlocked: boolean;
  bestScore?: number;
  completed?: boolean;
}) {
  const { character } = scenario;
  const body = (
    <>
      <div className={`flex w-32 shrink-0 items-end overflow-hidden sm:w-auto sm:px-6 sm:pt-6 ${unlocked ? "bg-cat text-white" : "bg-line text-ink-muted"}`}>
        <Portrait character={character} className={`mx-auto w-full max-w-64 ${unlocked ? "" : "opacity-45 grayscale"}`} />
      </div>
      <div className="min-w-0 flex-1 sm:pt-4">
        <p className="text-sm text-ink-muted">
          Level {scenario.level}, {scenario.difficulty}
        </p>
        <h2 className="mt-1 text-2xl group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-3xl">
          {scenario.title}
        </h2>
        <p className="mt-2 text-sm leading-snug sm:text-base">
          <b>{character.name}.</b> {character.role}
        </p>
        <p className="mt-3 text-sm font-bold sm:text-base">
          {!unlocked ? (
            <span className="font-normal text-ink-muted">Beat level {scenario.level - 1} first</span>
          ) : bestScore === undefined ? (
            <span className="underline decoration-2 underline-offset-4">Play</span>
          ) : (
            <>
              {completed ? "Beaten" : "Not beaten yet"}, best score {bestScore}
            </>
          )}
        </p>
      </div>
    </>
  );
  const layout = "flex gap-4 sm:block";
  return unlocked ? (
    <Link href={`/play/${scenario.id}`} className={`group ${layout}`}>
      {body}
    </Link>
  ) : (
    <div className={layout}>{body}</div>
  );
}
