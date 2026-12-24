// All calls to the FastAPI backend live here. Types mirror content/*.json and backend/main.py.

// On Vercel the backend answers under /api on the same domain (see vercel.json), so production needs no URL.
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:8000");

export type Category = {
  id: string;
  domain?: string;
  domain_name?: string;
  name: string;
  icon: string;
  description: string;
  meter_label?: string;
  status: "live" | "coming_soon";
};

export type ScenarioCard = {
  id: string;
  category_id: string;
  level: number;
  title: string;
  difficulty: string;
};

export type Concept = { id: string; name: string; summary: string };

export type Sms = { from: string; text: string };

export type Scenario = ScenarioCard & {
  character: { name: string; role: string; avatar?: string };
  mission: { objective: string; situation: string };
  opening_message: string;
  sms?: Sms;
  checklist: { concept_id: string; name: string; hint: string; points: number }[];
  max_turns: number;
  meter_label: string;
  playbook: { concepts: Concept[]; sources: { title: string; url: string }[] };
};

export type ChatMessage = { role: "player" | "character"; text: string };
export type GameStatus = "ongoing" | "win" | "lose" | "ended";

export type ChatResponse = {
  reply: string;
  meter: number;
  checklist_hit: string[];
  status: GameStatus;
};

export type ItemFeedback = {
  concept_id: string;
  used: boolean;
  quote: string;
  why: string;
  suggestion: string;
};

export type KeyMoment = {
  message_index: number;
  kind: "strength" | "mistake" | "missed_opportunity";
  quote: string;
  note: string;
  better_reply: string;
};

export type EvaluateResponse = {
  result: "win" | "lose";
  score: number;
  raw_score?: number | null;
  summary?: string;
  used: string[];
  missed: string[];
  red_flags_spotted: string[];
  tips: string[];
  debrief: string;
  item_feedback?: ItemFeedback[];
  key_moments?: KeyMoment[];
};

async function request<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export const api = {
  categories: () => request<Category[]>("/api/categories"),
  scenarios: (categoryId: string) => request<ScenarioCard[]>(`/api/categories/${categoryId}/scenarios`),
  scenario: (scenarioId: string) => request<Scenario>(`/api/scenarios/${scenarioId}`),
  chat: (scenario_id: string, history: ChatMessage[], message: string, known_hits: string[] = []) =>
    request<ChatResponse>("/api/chat", { scenario_id, history, message, known_hits }),
  evaluate: (scenario_id: string, history: ChatMessage[]) =>
    request<EvaluateResponse>("/api/evaluate", { scenario_id, history }),
};
