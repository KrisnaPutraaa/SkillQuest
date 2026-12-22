import type { Category } from "./api";

export type DomainMeta = {
  id: string;
  name: string;
  description: string;
};

export const DOMAINS: DomainMeta[] = [
  {
    id: "everyday-money",
    name: "Everyday Life & Money",
    description: "Protect your wallet, spot pressure tactics, and make smarter daily deals.",
  },
  {
    id: "career-workplace",
    name: "Career & Workplace",
    description: "Handle interviews, salary talks, outreach, and tough manager conversations.",
  },
  {
    id: "tech-safety",
    name: "Tech, Safety & Digital",
    description: "Verify AI fakes, check sources, and stay calm when information looks urgent.",
  },
  {
    id: "communication-growth",
    name: "Communication & Growth",
    description: "Set healthy boundaries and listen deeply without losing your own voice.",
  },
];

export type DomainGroup = DomainMeta & {
  categories: Category[];
  liveCount: number;
};

export function groupByDomain(categories: Category[]): DomainGroup[] {
  const byId = new Map<string, Category[]>();
  for (const cat of categories) {
    const key = cat.domain ?? "other";
    const list = byId.get(key) ?? [];
    list.push(cat);
    byId.set(key, list);
  }

  const ordered: DomainGroup[] = [];
  for (const meta of DOMAINS) {
    const list = byId.get(meta.id);
    if (!list || list.length === 0) continue;
    ordered.push({
      ...meta,
      categories: list,
      liveCount: list.filter((c) => c.status === "live").length,
    });
    byId.delete(meta.id);
  }

  for (const [id, list] of byId.entries()) {
    ordered.push({
      id,
      name: list[0]?.domain_name ?? id.replace(/-/g, " "),
      description: "Practice real-life skills by chatting with an AI character.",
      categories: list,
      liveCount: list.filter((c) => c.status === "live").length,
    });
  }

  return ordered;
}

export function findDomain(domainId: string, categories: Category[]): DomainGroup | null {
  return groupByDomain(categories).find((d) => d.id === domainId) ?? null;
}
