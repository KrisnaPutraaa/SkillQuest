import type { ChatMessage, EvaluateResponse, KeyMoment, Scenario } from "@/lib/api";
import Portrait from "./Portrait";
import SmsNotice from "./SmsNotice";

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

const MOMENT_META: Record<KeyMoment["kind"], { label: string; badgeClass: string }> = {
  strength: { label: "Strength", badgeClass: "bg-brand text-ink" },
  mistake: { label: "Mistake", badgeClass: "bg-cat text-white" },
  missed_opportunity: { label: "Missed chance", badgeClass: "bg-bubble text-ink" },
};

function spottedHeading(categoryId: string) {
  if (categoryId === "scam-defense") return "Red flags you spotted";
  if (categoryId === "negotiation") return "Interests & tactics you spotted";
  if (categoryId === "boundary-setting") return "Pressure tactics you noticed";
  if (categoryId === "deepfake-verification") return "Red flags & fake cues you spotted";
  return "What you picked up on";
}

// Result screen body.
export default function ResultCard({
  result,
  scenario,
  history = [],
}: {
  result: EvaluateResponse;
  scenario: Scenario;
  history?: ChatMessage[];
}) {
  const { character } = scenario;
  const won = result.result === "win";
  const used = new Set(result.used);
  const feedbackById = new Map((result.item_feedback ?? []).map((f) => [f.concept_id, f]));
  const moments = result.key_moments ?? [];
  const momentsByIndex = new Map<number, KeyMoment[]>();
  for (const m of moments) {
    const list = momentsByIndex.get(m.message_index) ?? [];
    list.push(m);
    momentsByIndex.set(m.message_index, list);
  }
  const cappedByLoss =
    !won && typeof result.raw_score === "number" && result.raw_score > result.score;

  // Map transcript index -> human-friendly player turn number (1-based)
  const playerTurnNum = new Map<number, number>();
  let turnCounter = 0;
  history.forEach((msg, idx) => {
    if (msg.role === "player") {
      turnCounter += 1;
      playerTurnNum.set(idx, turnCounter);
    }
  });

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
            {cappedByLoss && (
              <p className="mt-2 max-w-[48ch] text-sm text-white/85">
                You earned {result.raw_score} checklist points, but the score stops at {result.score} unless you win.
              </p>
            )}
            {result.summary && (
              <p className="mt-4 max-w-[54ch] text-base leading-snug text-white/95 sm:text-lg">
                {result.summary}
              </p>
            )}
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
              const fb = feedbackById.get(item.concept_id);
              return (
                <li key={item.concept_id} className="border-b py-3.5 leading-snug">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className={done ? "font-bold" : "text-ink-muted"}>{item.name}</span>
                    <span className={`shrink-0 text-sm tabular-nums ${done ? "bg-brand px-1.5 font-bold" : "text-ink-muted"}`}>
                      {done ? `Used, ${item.points} pts` : `Missed, ${item.points} pts`}
                    </span>
                  </div>
                  {fb?.quote && (
                    <p className="mt-1.5 text-sm text-ink-muted">
                      You said: <span className="bg-brand/40 px-1 font-medium text-ink">&ldquo;{fb.quote}&rdquo;</span>
                    </p>
                  )}
                  {fb?.why && (
                    <p className="mt-1 text-sm text-ink-muted">{fb.why}</p>
                  )}
                  {!done && fb?.suggestion && (
                    <p className="mt-1.5 border-l-2 border-ink pl-2.5 text-sm">
                      <span className="font-bold">Try saying:</span> &ldquo;{fb.suggestion}&rdquo;
                    </p>
                  )}
                </li>
              );
            })}
            <li className="flex items-baseline justify-between gap-4 py-3 text-sm font-bold">
              <span>{cappedByLoss ? "Final score (capped on loss)" : "Total score"}</span>
              <span className="tabular-nums">{result.score} / 100</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl">What was really going on</h2>
          <p className="mt-3 max-w-[60ch] leading-relaxed">{result.debrief}</p>
        </section>

        {moments.length > 0 && (
          <section className="lg:col-span-2">
            <h2 className="text-2xl">Key moments &amp; mistakes</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {moments.map((m, i) => {
                const meta = MOMENT_META[m.kind];
                const turnLabel = playerTurnNum.get(m.message_index);
                return (
                  <article key={`${m.message_index}-${m.kind}-${i}`} className="border-2 border-ink bg-paper p-4 leading-snug">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs font-bold text-ink-muted tabular-nums">
                        {turnLabel ? `Your message #${turnLabel}` : `Message #${m.message_index + 1}`}
                      </span>
                    </div>
                    {m.quote && (
                      <p dir="auto" className="mt-3 bg-bubble px-3 py-2 text-sm italic">&ldquo;{m.quote}&rdquo;</p>
                    )}
                    <p className="mt-2.5 text-sm">{m.note}</p>
                    {m.better_reply && (
                      <p className="mt-2.5 border-l-2 border-brand pl-2.5 text-sm">
                        <span className="font-bold">Better reply:</span> &ldquo;{m.better_reply}&rdquo;
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <Notes title={spottedHeading(scenario.category_id)} items={result.red_flags_spotted} />
        <Notes title="Try this next time" items={result.tips} />

        {history.length > 0 && (
          <details className="border-t pt-5 lg:col-span-2">
            <summary className="cursor-pointer text-xl font-extrabold [font-stretch:78%]">
              Review your chat ({history.filter((h) => h.role === "player").length}{" "}
              {playerTurnNum.size === 1 ? "message" : "messages"} sent)
            </summary>
            <div className="mt-4 max-w-3xl space-y-3">
              {history.map((msg, idx) => {
                const isPlayer = msg.role === "player";
                const attached = momentsByIndex.get(idx) ?? [];
                return (
                  <div key={idx} className={`flex flex-col ${isPlayer ? "items-end" : "items-start"}`}>
                    <p
                      dir="auto"
                      className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-snug [overflow-wrap:anywhere] whitespace-pre-wrap sm:max-w-[75%] ${
                        isPlayer
                          ? "rounded-[14px_14px_0_14px] bg-ink text-white"
                          : "rounded-[14px_14px_14px_0] bg-bubble"
                      }`}
                    >
                      <span className="sr-only">{isPlayer ? "You: " : `${character.name}: `}</span>
                      {msg.text}
                    </p>
                    {attached.map((m, mi) => {
                      const meta = MOMENT_META[m.kind];
                      return (
                        <div key={mi} className="mt-1.5 max-w-[85%] border border-ink bg-paper px-3 py-2 text-xs leading-snug sm:max-w-[75%]">
                          <span className={`mr-2 inline-block px-1.5 py-0.5 font-bold uppercase tracking-wide ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span>{m.note}</span>
                          {m.better_reply && (
                            <span className="mt-1 block text-ink-muted">
                              <b className="text-ink">Try instead:</b> &ldquo;{m.better_reply}&rdquo;
                            </span>
                          )}
                        </div>
                      );
                    })}
                    {idx === 0 && scenario.sms && (
                      <div className="mt-3 flex w-full flex-col text-sm">
                        <SmsNotice sms={scenario.sms} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        )}
      </div>
    </>
  );
}
