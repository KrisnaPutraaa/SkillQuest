import type { EvaluateResponse, Scenario } from "@/lib/api";
import Portrait from "./Portrait";

function Notes({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="text-2xl">{title}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-snug">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

// Result screen body.
export default function ResultCard({ result, scenario }: { result: EvaluateResponse; scenario: Scenario }) {
  const { character } = scenario;
  const won = result.result === "win";
  const used = new Set(result.used);

  return (
    <>
      <div className={`overflow-hidden text-white ${won ? "bg-cat" : "bg-ink"}`}>
        <div className="wrap flex items-end justify-between gap-4">
          <div className="min-w-0 py-8 sm:py-12">
            <p>{scenario.title}</p>
            <h1 className="mt-2 text-4xl sm:text-6xl">
              {won ? `You handled ${character.name}.` : `${character.name} got the better of you.`}
            </h1>
            <p className="mt-5 text-7xl leading-none font-extrabold tabular-nums [font-stretch:78%] sm:text-8xl">
              {result.score}
              <span className="ml-2 text-xl font-normal [font-stretch:100%]">out of 100</span>
            </p>
          </div>
          <Portrait character={character} className={`-mr-4 w-32 shrink-0 sm:mr-0 sm:w-64 ${won ? "" : "grayscale"}`} />
        </div>
      </div>

      <div className="wrap grid gap-x-16 gap-y-10 py-10 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl">Your playbook</h2>
          <ul className="mt-3 border-t">
            {scenario.checklist.map((item) => {
              const done = used.has(item.concept_id);
              return (
                <li key={item.concept_id} className="flex items-baseline justify-between gap-4 border-b py-3 leading-snug">
                  <span className={done ? "font-bold" : "text-ink-muted"}>{item.name}</span>
                  <span className={`shrink-0 tabular-nums ${done ? "bg-brand px-1.5 font-bold" : "text-ink-muted"}`}>
                    {done ? `Used, ${item.points} pts` : `Missed, ${item.points} pts`}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl">What was really going on</h2>
          <p className="mt-3 max-w-[60ch] leading-relaxed">{result.debrief}</p>
        </section>
        <Notes title="What you picked up on" items={result.red_flags_spotted} />
        <Notes title="Try this next time" items={result.tips} />
      </div>
    </>
  );
}
