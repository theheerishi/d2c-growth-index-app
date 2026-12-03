import { askClaude } from "./claude";
import { extractJson } from "./util";
import type { Report, Teardown } from "./types";

const SYSTEM = `You are a sharp growth-marketing analyst writing a short teardown of an Indian D2C brand's marketing for its founders.
Use only the data given. Never invent numbers. When something is an inference, say so. Ad counts and formats are signals of effort, not spend or results; say that where it matters.
Plain English, specific, no hype.`;

export async function writeTeardown(r: Report): Promise<Teardown> {
  const data = {
    brand: r.name,
    profile: r.profile && {
      category: r.profile.category,
      description: r.profile.description,
      funding: r.profile.funding,
      financials: r.profile.financials,
      competitors: r.profile.competitors?.map((c) => c.name),
    },
    meta: r.meta && {
      liveAdsFetched: r.meta.fetched,
      cappedAt300: r.meta.capped,
      videoPct: r.meta.videoPct,
      carouselPct: r.meta.carouselPct,
      creatorCollabPct: r.meta.collabPct,
      launchedLast30DaysPct: r.meta.fresh30Pct,
      oldestLiveAd: r.meta.oldest,
      destinations: r.meta.destinations,
      offerTypesInCopy: r.meta.offers,
      topAdCopy: r.meta.ads.slice(0, 15).map((a) => ({ text: a.text.slice(0, 200), format: a.format, started: a.started, destination: a.destination, collab: a.collab })),
    },
    google: r.google && { allTimeAds: r.google.total, text: r.google.text, image: r.google.image, video: r.google.video, recent: r.google.recent },
  };
  const prompt = `Here is what we collected about "${r.name}" (JSON):
${JSON.stringify(data)}

Write:
- headline: one punchy sentence (max 14 words) on the most interesting thing in its marketing.
- summary: 2-3 sentences.
- findings: 3-5 items, each a short title and 1-3 sentences grounded in the numbers.
- tests: 3-5 things a growth team could test next, each a short title and 1-2 sentences, framed as hypotheses.

Return only JSON inside <json></json>: {"headline":string,"summary":string,"findings":[{"title":string,"body":string}],"tests":[{"title":string,"body":string}]}`;
  const j = extractJson(await askClaude({ system: SYSTEM, prompt, maxTokens: 2500 }));
  return {
    headline: j.headline ?? "",
    summary: j.summary ?? "",
    findings: Array.isArray(j.findings) ? j.findings.slice(0, 5) : [],
    tests: Array.isArray(j.tests) ? j.tests.slice(0, 5) : [],
  };
}
