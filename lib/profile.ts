import { askAI, aiProvider } from "./ai";
import { searchBlock } from "./search";
import { extractJson, extractGrounding } from "./util";
import type { Profile } from "./types";

const SYSTEM = `You are a careful research analyst covering Indian D2C and consumer brands.
You use web search to find facts and you never guess. If a fact is not stated in a source you found, use null.
Prefer primary or reputable sources: the brand's own site, Inc42, Entrackr, YourStory, Economic Times, Mint, Business Standard, VCCircle, company filings as reported in the press.
Amounts stay in the currency and units the source used (e.g. "₹75 Cr", "$15M").`;

export async function researchProfile(name: string): Promise<Profile> {
  const prompt = `Research the Indian consumer brand "${name}".

Find:
1. Its official website domain, Facebook page URL and Instagram handle.
2. Category (e.g. "women's footwear and bags"), HQ city, founding year, a one-line description.
3. Founders with roles.
4. Every funding round you can find: date (YYYY-MM or YYYY-MM-DD), round name, amount, investors, and the source URL.
5. Annual financials reported from company filings (Registrar of Companies) for the latest 1-2 fiscal years: revenue, advertising/marketing spend, net profit or loss, with the source URL.
6. Five direct competitors: other Indian brands selling similar products at a similar price point, preferably D2C, each with a short reason.

If the name is ambiguous, pick the Indian D2C/consumer brand and say which in the description.

Return only this JSON inside <json></json> tags:
{"name":string,"domain":string|null,"facebookPage":string|null,"instagram":string|null,"category":string|null,"city":string|null,"founded":string|null,"description":string|null,
"founders":[{"name":string,"role":string|null}],
"funding":[{"date":string|null,"round":string|null,"amount":string|null,"investors":[string],"source":string|null}],
"totalFunding":string|null,
"financials":[{"fy":string,"revenue":string|null,"adSpend":string|null,"netResult":string|null,"source":string|null}],
"competitors":[{"name":string,"why":string|null}],
"sources":[{"title":string,"url":string}]}`;

  let full = prompt;
  // Free Gemini has no built-in search: hand it Google results to work from.
  if (aiProvider() === "gemini" && process.env.GEMINI_GROUNDING !== "1") {
    const { text: block } = await searchBlock([
      `${name} brand India founders funding raised`,
      `${name} revenue FY25 loss advertising expenses`,
      `${name} official website instagram`,
      `${name} brand competitors India`,
    ]);
    if (!block) throw new Error("No search results to research from (check SERPAPI_KEY).");
    full = `${prompt}

Use ONLY these Google search results as evidence. Every source URL you return must come from this list. If they do not state a fact, use null.

${block}`;
  }
  const text = await askAI({ system: SYSTEM, prompt: full, webSearch: 10, maxTokens: 6000 });
  const j = extractJson(text);
  return {
    name: j.name || name,
    domain: j.domain ? String(j.domain).replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "") : null,
    facebookPage: j.facebookPage ?? null,
    instagram: j.instagram ?? null,
    category: j.category ?? null,
    city: j.city ?? null,
    founded: j.founded ? String(j.founded) : null,
    description: j.description ?? null,
    founders: Array.isArray(j.founders) ? j.founders : [],
    funding: (Array.isArray(j.funding) ? j.funding : []).sort((a: any, b: any) => String(b.date ?? "").localeCompare(String(a.date ?? ""))),
    totalFunding: j.totalFunding ?? null,
    financials: Array.isArray(j.financials) ? j.financials : [],
    competitors: (Array.isArray(j.competitors) ? j.competitors : []).slice(0, 6),
    sources: [...(Array.isArray(j.sources) ? j.sources : []), ...extractGrounding(text)].filter((s: any) => /^https?:\/\//.test(s?.url ?? "")).slice(0, 15),
  };
}
