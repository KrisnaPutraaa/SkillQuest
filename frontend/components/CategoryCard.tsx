import Link from "next/link";
import type { Category } from "@/lib/api";

function CategoryIcon({ name, live }: { name: string; live: boolean }) {
  const tone = live ? "bg-primary-soft text-primary border-primary-line" : "bg-surface-muted text-ink-subtle border-line";
  return (
    <span className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${tone}`}>
      {name === "shield" ? (
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z" />
          <path d="M9.5 12l1.8 1.8 3.5-3.6" />
        </svg>
      ) : name === "handshake" ? (
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 17l-2 2a2 2 0 01-2.8-2.8l1.2-1.2" />
          <path d="M14 14l2.5 2.5a2 2 0 01-2.8 2.8L11 16.5" />
          <path d="M3 10l4-4 4 2 4-2 6 4-3 5-3-1" />
          <path d="M3 10l3 5" />
          <path d="M9.5 11.5L13 8" />
        </svg>
      ) : name === "megaphone" ? (
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11v2a2 2 0 002 2h2l3 4h2v-4l7-3V7l-7-3H5a2 2 0 00-2 2v5z" />
          <path d="M18 9.5a3 3 0 010 5" />
        </svg>
      ) : (
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 3 14.9 8.9 21.4 9.8 16.7 14.4 17.8 20.8 12 17.8 6.2 20.8 7.3 14.4 2.6 9.8 9.1 8.9 12 3" />
        </svg>
      )}
    </span>
  );
}

// Home screen card. Props kept unchanged.
export default function CategoryCard({ category, progress }: { category: Category; progress?: string }) {
  const live = category.status === "live";
  const body = (
    <div
      className={`group flex h-full flex-col rounded-2xl border p-6 transition ${
        live
          ? "border-line bg-surface shadow-xs hover:-translate-y-0.5 hover:border-primary-line hover:shadow-md"
          : "border-line bg-surface-muted/70 opacity-75"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <CategoryIcon name={category.icon} live={live} />
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
            live
              ? "border-primary-line bg-primary-soft text-primary"
              : "border-accent-line bg-accent-soft text-accent"
          }`}
        >
          {live ? "Playable" : "Coming soon"}
        </span>
      </div>
      <h2 className="mt-4 text-xl font-bold tracking-tight text-ink">{category.name}</h2>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-muted">{category.description}</p>
      <div className="mt-5 flex items-center justify-between text-xs font-semibold">
        <span className="uppercase tracking-wide text-ink-subtle">{live ? progress ?? "Start practicing" : "In progress"}</span>
        {live && (
          <svg className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
          </svg>
        )}
      </div>
    </div>
  );
  return live ? (
    <Link href={`/${category.id}`} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl">
      {body}
    </Link>
  ) : (
    body
  );
}
