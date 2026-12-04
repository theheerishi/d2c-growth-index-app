/**
 * Plain Google web search through SerpApi, used to give Gemini real sources on
 * the free tier (where Gemini's own search grounding is not available).
 */
export type Hit = { title: string; url: string; snippet: string; date?: string };

export async function googleSearch(q: string, num = 8): Promise<Hit[]> {
  const key = process.env.SERPAPI_KEY;
  if (!key) return [];
  const p = new URLSearchParams({ engine: "google", q, gl: "in", hl: "en", num: String(num), api_key: key });
  const res = await fetch(`https://serpapi.com/search.json?${p}`);
  if (!res.ok) throw new Error(`SerpApi search ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  const hits: Hit[] = (j.organic_results ?? []).map((r: any) => ({ title: r.title, url: r.link, snippet: r.snippet ?? "", date: r.date }));
  const kg = j.knowledge_graph;
  if (kg?.description) hits.unshift({ title: kg.title ?? q, url: kg.website ?? kg.source?.link ?? "", snippet: [kg.description, ...Object.entries(kg).filter(([k, v]) => typeof v === "string" && /founder|founded|headquarters|ceo|parent/i.test(k)).map(([k, v]) => `${k}: ${v}`)].join(" · ") });
  return hits.filter((h) => h.url);
}

/** Runs several searches and formats them as a numbered source list for a prompt. */
export async function searchBlock(queries: string[]): Promise<{ text: string; hits: Hit[] }> {
  const results = await Promise.all(queries.map((q) => googleSearch(q).catch(() => [] as Hit[])));
  const seen = new Set<string>();
  const hits = results.flat().filter((h) => (seen.has(h.url) ? false : (seen.add(h.url), true)));
  const text = hits.map((h, i) => `[${i + 1}] ${h.title}${h.date ? ` (${h.date})` : ""}\n${h.url}\n${h.snippet}`).join("\n\n");
  return { text, hits };
}
