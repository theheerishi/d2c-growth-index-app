import { pick, toIsoDate, hostOf, pct } from "./util";
import type { MetaAd, MetaReport, Profile, Count, AdFormat } from "./types";

/**
 * Live Meta ads via an Apify actor that reads Meta's public Ad Library.
 * Default actor: curious_coder/facebook-ads-library-scraper (input: urls, count,
 * scrapePageAds.*). Output field names vary between actors and versions, so
 * normalise() reads several known spellings.
 */
const ACTOR = process.env.APIFY_META_ACTOR || "curious_coder~facebook-ads-library-scraper";
const LIMIT = Number(process.env.META_AD_LIMIT || 300);

const QCOMM = /blinkit|zepto|swiggy|instamart|bigbasket|flipkart\.com\/.*minutes|jiomart/i;
const MARKET = /amazon\.|flipkart\.|myntra\.|nykaa|ajio\.|meesho\.|tatacliq|firstcry/i;
const SOCIAL = /instagram\.com|facebook\.com|fb\.com|wa\.me|whatsapp|m\.me/i;

const OFFER_RULES: [string, RegExp][] = [
  ["Discount (% / flat off)", /\b\d{1,2}\s?%\s?off\b|\bflat\s?(?:₹|rs\.?\s?)?\d+|\bup\s?to\s?\d{1,2}\s?%|\bdiscount/i],
  ["Buy X get Y", /\bbuy\s?(?:\d+|one|two)(?:\s+[a-z]+)?\s?,?\s?get\s?(?:\d+|one|two)|\bbogo\b|\bb\dg\d\b|\btwo for (?:the price of )?one\b/i],
  ["Bundle / combo", /\bcombo\b|\bbundle\b|\bany\s?\d+\s?(?:for|@)|\bpack of\s?\d+/i],
  ["Sale event", /\bsale\b|\beors\b|big billion|great indian/i],
  ["Free gift / shipping", /\bfree\s(?:gift|shipping|delivery)|\bfree\b.*\bwith\b/i],
  ["Price shown", /₹\s?\d|\brs\.?\s?\d|\binr\s?\d/i],
];

export function libraryUrl(profile: Profile | undefined, name: string) {
  return `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=IN&q=${encodeURIComponent(name)}&search_type=keyword_unordered&media_type=all`;
}

function normalise(it: any, brandDomain: string | null): MetaAd | null {
  const id = String(pick(it, "ad_archive_id", "adArchiveID", "adArchiveId", "ad_id", "adId", "id") ?? "");
  if (!id) return null;
  const snap = pick(it, "snapshot") ?? {};
  const text = String(
    pick(it, "snapshot.body.text", "snapshot.body.markup.__html", "snapshot.cards.0.body", "body.text", "ad_creative_bodies.0", "adText", "text") ?? ""
  ).replace(/<[^>]+>/g, " ").replace(/\{\{product\.[a-z_]+\}\}/gi, "").replace(/\s+/g, " ").trim();
  const link = pick(it, "snapshot.link_url", "snapshot.cards.0.link_url", "link_url", "linkUrl") ?? null;
  const fmtRaw = String(pick(it, "snapshot.display_format", "display_format", "displayFormat") ?? "").toUpperCase();
  const hasVideo = (snap.videos?.length ?? 0) > 0 || (snap.cards ?? []).some((c: any) => c?.video_hd_url || c?.video_sd_url);
  let format: AdFormat = "other";
  if (fmtRaw.includes("VIDEO") || hasVideo) format = "video";
  else if (fmtRaw.includes("CAROUSEL") || (snap.cards?.length ?? 0) > 1) format = "carousel";
  else if (fmtRaw.includes("DCO") || fmtRaw.includes("DPA")) format = "dynamic";
  else if (fmtRaw.includes("IMAGE") || (snap.images?.length ?? 0) > 0) format = "image";

  const host = hostOf(link);
  let destination = "No link shown";
  if (host) {
    if (brandDomain && host.endsWith(brandDomain)) destination = "Own website";
    else if (QCOMM.test(link)) destination = "Quick commerce";
    else if (MARKET.test(link)) destination = "Marketplace";
    else if (SOCIAL.test(link)) destination = "Social / profile";
    else destination = "Other site";
  }
  const page = pick(it, "page_name", "pageName", "snapshot.page_name") ?? null;
  const snapPage = pick(it, "snapshot.page_name") ?? null;
  const collab =
    !!pick(it, "snapshot.branded_content", "branded_content") ||
    (page && snapPage && page !== snapPage) ||
    /(^|\s)#(ad|collab|partner)\b/i.test(text);

  return {
    id,
    page,
    text: text.slice(0, 400),
    cta: pick(it, "snapshot.cta_text", "cta_text", "ctaText") ?? null,
    link: link ? String(link) : null,
    destination,
    format,
    started: toIsoDate(pick(it, "start_date", "startDate", "start_date_string", "startDateString")),
    collab: !!collab,
    variants: Number(pick(it, "collation_count", "collationCount")) || null,
    url: `https://www.facebook.com/ads/library/?id=${id}`,
  };
}

const tally = (xs: string[]): Count[] => {
  const m = new Map<string, number>();
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
};

export async function fetchMeta(name: string, profile: Profile | undefined): Promise<MetaReport> {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error("APIFY_TOKEN is not set");
  const fbPage = profile?.facebookPage && /facebook\.com\//i.test(profile.facebookPage) ? profile.facebookPage : null;
  const source = fbPage ?? libraryUrl(profile, name);

  const url = `https://api.apify.com/v2/acts/${ACTOR}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=240`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      urls: [{ url: source }],
      count: LIMIT,
      limitPerSource: LIMIT,
      "scrapePageAds.activeStatus": "active",
      "scrapePageAds.countryCode": "IN",
      "scrapePageAds.sortBy": "impressions_desc",
    }),
  });
  if (!res.ok) throw new Error(`Apify ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const items: any[] = await res.json();

  let ads = items.map((it) => normalise(it, profile?.domain ?? null)).filter(Boolean) as MetaAd[];
  // A keyword search returns many advertisers: keep the brand's main page.
  if (!fbPage && ads.length) {
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/^the /, "").trim();
    const full = norm(name);
    const word = full.split(" ").find((w) => w.length >= 3) ?? full;
    const pages = tally(ads.map((a) => a.page ?? "")).filter((c) => c.label);
    const top = pages.find((c) => norm(c.label).includes(full)) ?? pages.find((c) => norm(c.label).includes(word));
    if (top) ads = ads.filter((a) => a.page === top.label || a.collab);
  }
  // Without a known domain, the host the brand links to most is taken as its own site.
  if (!profile?.domain && ads.length) {
    const own = tally(ads.filter((a) => a.destination === "Other site").map((a) => hostOf(a.link) ?? "")).find((c) => c.label);
    if (own && own.count >= ads.length * 0.3) ads = ads.map((a) => (a.destination === "Other site" && hostOf(a.link) === own.label ? { ...a, destination: "Own website" } : a));
  }
  const n = ads.length;
  const now = Date.now();
  const fresh = ads.filter((a) => a.started && now - new Date(a.started).getTime() <= 30 * 864e5).length;
  const dates = ads.map((a) => a.started).filter(Boolean).sort() as string[];
  const offerLabels = ads.flatMap((a) => {
    const hit = OFFER_RULES.filter(([, re]) => re.test(a.text)).map(([l]) => l);
    return hit.length ? hit : ["No offer in copy"];
  });

  return {
    source,
    fetched: n,
    capped: items.length >= LIMIT,
    videoPct: pct(ads.filter((a) => a.format === "video").length, n),
    carouselPct: pct(ads.filter((a) => a.format === "carousel").length, n),
    collabPct: pct(ads.filter((a) => a.collab).length, n),
    fresh30Pct: pct(fresh, n),
    oldest: dates[0] ?? null,
    destinations: tally(ads.map((a) => a.destination)),
    offers: tally(offerLabels),
    ads: ads.slice(0, 24),
    libraryUrl: libraryUrl(profile, name),
  };
}
