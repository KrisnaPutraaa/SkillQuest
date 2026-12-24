"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import CategoryCard from "@/components/CategoryCard";
import Notice from "@/components/Notice";
import { api, errorText, type Category, type Scenario } from "@/lib/api";
import { findDomain } from "@/lib/domains";
import { loadLevels } from "@/lib/levels";

export default function DomainView() {
  const { domain: domainId } = useParams<{ domain: string }>();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [levels, setLevels] = useState<Record<string, Scenario[]>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cats = await api.categories();
        const group = findDomain(domainId, cats);
        if (!group) {
          if (active) setCategories(cats);
          return;
        }
        const entries = await Promise.all(
          group.categories
            .filter((c) => c.status === "live")
            .map(async (c) => [c.id, await loadLevels(c.id).catch(() => [])] as const)
        );
        if (!active) return;
        setLevels(Object.fromEntries(entries));
        setCategories(cats);
      } catch (e) {
        if (active) setError(errorText(e));
      }
    })();
    return () => {
      active = false;
    };
  }, [domainId]);

  if (error) {
    return (
      <div className="wrap py-10">
        <Notice>{error}</Notice>
      </div>
    );
  }
  if (!categories) return <p className="wrap py-10 text-ink-muted">Loading domain…</p>;

  const domain = findDomain(domainId, categories);
  if (!domain) {
    return (
      <div className="wrap py-10">
        <Link href="/" className="underline underline-offset-4 hover:decoration-2">
          All domains
        </Link>
        <p className="mt-4">Domain not found.</p>
      </div>
    );
  }

  const live = domain.categories.filter((c) => c.status === "live");
  const upcoming = domain.categories.filter((c) => c.status !== "live");

  return (
    <div data-domain={domain.id}>
      <div className="bg-cat text-white">
        <div className="wrap py-8 sm:py-12">
          <Link href="/" className="inline-block underline underline-offset-4 hover:decoration-2">
            &larr; All domains
          </Link>
          <h1 className="mt-4 text-5xl sm:text-7xl">{domain.name}</h1>
          <p className="mt-3 max-w-[52ch] text-lg leading-snug opacity-95">{domain.description}</p>
        </div>
      </div>

      <div className="wrap py-10 sm:py-14">
        {live.length > 0 && (
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {live.map((c) => (
              <CategoryCard key={c.id} category={c} levels={levels[c.id] ?? []} />
            ))}
          </div>
        )}

        {upcoming.length > 0 && (
          <section className={live.length > 0 ? "mt-14 border-t pt-10" : ""}>
            <h2 className="text-3xl">{live.length > 0 ? "Coming next in this domain" : "Coming soon"}</h2>
            <p className="mt-2 text-ink-muted">
              Planned skill categories ready to plug in once their playbooks and scenarios are added.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((cat) => (
                <div key={cat.id} className="flex flex-col border-2 border-line bg-bubble/50 p-5">
                  <span className="self-start border border-line bg-paper px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-ink-muted">
                    Coming soon
                  </span>
                  <h3 className="mt-3 text-2xl font-extrabold text-ink [font-stretch:78%]">{cat.name}</h3>
                  <p className="mt-2 flex-1 text-sm leading-snug text-ink-muted">{cat.description}</p>
                  {cat.meter_label && (
                    <p className="mt-4 text-xs font-bold uppercase tracking-wide text-ink-muted">
                      Meter: {cat.meter_label}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
