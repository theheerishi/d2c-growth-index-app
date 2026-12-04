// Gemini adapter: model, no grounding on free tier, retry on 503, text cleaning, JSON extraction.
import assert from "node:assert/strict";
process.env.GEMINI_API_KEY = "x";
delete process.env.ANTHROPIC_API_KEY;
const calls: any[] = [];
let fail503 = 1;
(globalThis as any).fetch = async (url: string, init: any) => {
  calls.push({ url, body: JSON.parse(init.body) });
  if (fail503-- > 0) return { ok: false, status: 503, text: async () => "busy" };
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'A high‑refresh brand <json>{"name":"Zouk","sources":[]}</json>' }] } }] }) };
};
const { askAI, aiProvider } = await import("../../lib/ai.ts");
const { extractJson } = await import("../../lib/util.ts");
const out = await askAI({ system: "s", prompt: "p", webSearch: 10 });
assert.equal(aiProvider(), "gemini");
assert.ok(calls[0].url.includes("gemini-3.5-flash-lite"), "default model");
assert.equal(calls[0].body.tools, undefined, "no grounding without GEMINI_GROUNDING");
assert.equal(calls.length, 2, "retried once after 503");
assert.ok(out.includes("high-refresh"), "non-breaking hyphen cleaned");
assert.equal(extractJson(out).name, "Zouk");
assert.equal(extractJson('{"a":1}\n<grounding>[{"title":"t","url":"u"}]</grounding>').a, 1, "grounding block ignored");
console.log("ai.test: 6 assertions passed");
