"use client";

import { useEffect, useState } from "react";
import CategoryCard from "@/components/CategoryCard";
import { api, type Category } from "@/lib/api";

export default function HomeView() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(String(e)));
  }, []);

  return (
    <div>
      <h1 className="text-4xl font-black">Practice real life before it happens.</h1>
      <p className="mt-2 text-gray-600">Chat with an AI character, use the playbook, get scored.</p>
      {error && <p className="mt-6 text-red-600">Can&apos;t reach the backend: {error}</p>}
      {!categories && !error && <p className="mt-6 text-gray-400">Loading…</p>}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories?.map((c) => <CategoryCard key={c.id} category={c} />)}
      </div>
    </div>
  );
}
