import Link from "next/link";
import type { Category } from "@/lib/api";

const ICONS: Record<string, string> = { shield: "🛡️", handshake: "🤝", megaphone: "📣" };

// Home screen card. Eren: style freely, keep the props.
export default function CategoryCard({ category, progress }: { category: Category; progress?: string }) {
  const live = category.status === "live";
  const body = (
    <div
      className={`rounded-2xl border p-6 transition ${
        live ? "bg-white hover:shadow-lg hover:-translate-y-0.5" : "bg-gray-100 opacity-60"
      }`}
    >
      <div className="text-4xl">{ICONS[category.icon] ?? "⭐"}</div>
      <h2 className="mt-3 text-xl font-bold">{category.name}</h2>
      <p className="mt-1 text-sm text-gray-600">{category.description}</p>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {live ? progress ?? "" : "Coming soon"}
      </p>
    </div>
  );
  return live ? <Link href={`/${category.id}`}>{body}</Link> : body;
}
