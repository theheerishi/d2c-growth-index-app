/**
 * Minimal Anthropic Messages API client with optional server-side web search.
 * Docs: https://docs.claude.com — the web search tool runs on Anthropic's side.
 */
const API = "https://api.anthropic.com/v1/messages";

export async function askClaude(opts: {
  system: string;
  prompt: string;
  webSearch?: number; // max searches; 0/undefined = off
  maxTokens?: number;
}): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY is not set");
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const tools = opts.webSearch
    ? [{ type: "web_search_20250305", name: "web_search", max_uses: opts.webSearch, user_location: { type: "approximate", country: "IN" } }]
    : undefined;

  const messages: any[] = [{ role: "user", content: opts.prompt }];
  let text = "";
  // A long search can pause mid-turn; continue it a few times.
  for (let i = 0; i < 4; i++) {
    const res = await fetch(API, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model, max_tokens: opts.maxTokens ?? 4000, system: opts.system, messages, ...(tools ? { tools } : {}) }),
    });
    if (!res.ok) throw new Error(`Claude API ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    text += (data.content ?? [])
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
    if (data.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: data.content });
  }
  return text;
}
