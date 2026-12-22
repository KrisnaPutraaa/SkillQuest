import Link from "next/link";
import type { Category, Scenario } from "@/lib/api";
import { getProgress, isUnlocked } from "@/lib/progress";
import Portrait from "./Portrait";

function LevelRow({ level, unlocked, bestScore }: { level: Scenario; unlocked: boolean; bestScore?: number }) {
  const row = (
    <>
      <span className={`w-20 shrink-0 self-end overflow-hidden sm:w-24 ${unlocked ? "bg-cat text-white" : "bg-line text-ink-muted"}`}>
        <Portrait character={level.character} className={`w-full ${unlocked ? "" : "opacity-45 grayscale"}`} />
      </span>
      <span className="min-w-0 flex-1 py-3">
        <span className="block text-lg leading-tight font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
          {level.title}
        </span>
        <span className="mt-1 block text-sm text-ink-muted">
          {level.character.name}, {level.difficulty}
        </span>
      </span>
      <span className="shrink-0 text-right text-sm">
        {!unlocked ? (
          <span className="text-ink-muted">Beat level {level.level - 1} first</span>
        ) : bestScore !== undefined ? (
          <span className="font-bold tabular-nums">Best {bestScore}</span>
        ) : (
          <span className="font-bold underline decoration-2 underline-offset-4">Play</span>
        )}
      </span>
    </>
  );
  const layout = "flex items-center gap-4";
  return unlocked ? (
    <Link href={`/play/${level.id}`} className={`group ${layout}`}>
      {row}
    </Link>
  ) : (
    <div className={layout}>{row}</div>
  );
}

// One category on the Home screen with its levels listed underneath.
export default function CategoryCard({ category, levels }: { category: Category; levels: Scenario[] }) {
  const progress = getProgress();
  return (
    <section data-category={category.id}>
      <h2 className="text-4xl text-cat">
        <Link href={`/${category.id}`} className="hover:underline hover:decoration-4 hover:underline-offset-4">
          {category.name}
        </Link>
      </h2>
      <p className="mt-2 text-ink-muted">{category.description}</p>
      <ul className="mt-5 space-y-3">
        {levels.map((level) => (
          <li key={level.id}>
            <LevelRow level={level} unlocked={isUnlocked(level.level, levels)} bestScore={progress[level.id]?.bestScore} />
          </li>
        ))}
      </ul>
      {levels.length === 0 && <p className="mt-5">No levels here yet.</p>}
    </section>
  );
}
