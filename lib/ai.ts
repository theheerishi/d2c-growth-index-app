/**
 * One entry point for the AI steps. Uses Claude when ANTHROPIC_API_KEY is set,
 * otherwise Gemini when GEMINI_API_KEY is set (free tier works: see README).
 */
import { askClaude } from "./claude";
import { cleanText } from "./util";

export type AskOpts = {
  system: string;
  prompt: string;
  webSearch?: number; // max searches; 0/undefined = off
  maxTokens?: number;
};

export function aiProvider(): "claude" | "gemini" | null {
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export async function askAI(opts: AskOpts): Promise<string> {
  const p = aiProvider();
  if (p === "claude") return cleanText(await askClaude(opts));
  if (p === "gemini") return cleanText(await askGemini(opts));
  throw new Error("No AI key set: add ANTHROPIC_API_KEY or GEMINI_API_KEY.");
}

/**
 * Gemini generateContent with optional Grounding with Google Search.
 * Default model is gemini-3.5-flash-lite (2.5 is closed to new users). Gemini 3.x
 * has no search grounding on the free tier, so callers on Gemini pass search
 * results in the prompt instead (see lib/search.ts). Override with GEMINI_MODEL;
 * set GEMINI_GROUNDING=1 on a paid key to turn Google grounding back on.
 */
async function askGemini(opts: AskOpts): Promise<string> {
  const key = process.env.GEMINI_API_KEY!;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const body: any = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
    generationConfig: { maxOutputTokens: opts.maxTokens ?? 4000, temperature: 0.2 },
  };
  if (opts.webSearch && process.env.GEMINI_GROUNDING === "1") body.tools = [{ google_search: {} }];

  // Free-tier models often return 503 "high demand"; retry with backoff, then a sibling model.
  const models = [model, ...(process.env.GEMINI_MODEL ? [] : ["gemini-3.5-flash"])];
  let res: Response | null = null;
  outer: for (const m of models) {
    for (const wait of [0, 3000, 8000]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
      });
      if (res.status !== 503 && res.status !== 500) break outer;
    }
  }
  if (!res) throw new Error("Gemini: no response");
  if (!res.ok) {
    const t = (await res.text()).slice(0, 300);
    if (res.status === 429) throw new Error("Gemini free-tier limit reached for today. Try again tomorrow or add a paid key. " + t);
    throw new Error(`Gemini API ${res.status}: ${t}`);
  }
  const data = await res.json();
  const cand = data.candidates?.[0];
  const text = (cand?.content?.parts ?? []).map((p: any) => p.text ?? "").join("");
  if (!text) throw new Error("Gemini returned no text (" + (cand?.finishReason ?? "no candidate") + ")");

  // Append the pages Google grounded on, so the profile step can cite them.
  const chunks = cand?.groundingMetadata?.groundingChunks ?? [];
  const sources = chunks
    .map((c: any) => c.web)
    .filter((w: any) => w?.uri)
    .map((w: any) => ({ title: w.title || w.uri, url: w.uri }));
  return sources.length ? `${text}\n<grounding>${JSON.stringify(sources)}</grounding>` : text;
}
