import { toIsoDate } from "./util";
import type { GoogleReport, Profile } from "./types";

/** Google Ads Transparency Center via SerpApi (engine=google_ads_transparency_center). */
const BASE = "https://serpapi.com/search.json";
const INDIA = "2356"; // Google geo target id for India

async function query(text: string, format?: string): Promise<any> {
  const key = process.env.SERPAPI_KEY;
  if (!key) throw new Error("SERPAPI_KEY is not set");
  const p = new URLSearchParams({ engine: "google_ads_transparency_center", text, region: INDIA, num: "40", api_key: key });
  if (format) p.set("creative_format", format);
  const res = await fetch(`${BASE}?${p}`);
  if (!res.ok) throw new Error(`SerpApi ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const total = (j: any): number | null => {
  const t = j?.search_information?.total_results;
  if (typeof t === "number") return t;
  return Array.isArray(j?.ad_creatives) ? j.ad_creatives.length : null;
};

export async function fetchGoogle(name: string, profile: Profile | undefined): Promise<GoogleReport> {
  const q = profile?.domain || name;
  const [all, text, image, video] = await Promise.all([query(q), query(q, "text"), query(q, "image"), query(q, "video")]);
  const recent = (all?.ad_creatives ?? [])
    .slice()
    .sort((a: any, b: any) => (b.last_shown ?? 0) - (a.last_shown ?? 0))
    .slice(0, 8)
    .map((c: any) => ({
      format: c.format ?? "unknown",
      firstShown: toIsoDate(c.first_shown),
      lastShown: toIsoDate(c.last_shown),
      days: c.total_days_shown ?? null,
      link: c.details_link ?? null,
    }));
  return {
    query: q,
    total: total(all),
    text: total(text),
    image: total(image),
    video: total(video),
    recent,
    transparencyUrl: `https://adstransparency.google.com/?region=IN&${profile?.domain ? "domain=" + encodeURIComponent(profile.domain) : ""}`,
  };
}
