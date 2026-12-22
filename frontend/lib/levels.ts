import { api, type Scenario } from "./api";

/** Every level of a category with its character, in play order. */
export async function loadLevels(categoryId: string): Promise<Scenario[]> {
  const cards = await api.scenarios(categoryId);
  const levels = await Promise.all(cards.map((c) => api.scenario(c.id)));
  return levels.sort((a, b) => a.level - b.level);
}
