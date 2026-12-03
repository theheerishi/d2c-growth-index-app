import type { Report, MetaAd } from "./types";

/**
 * Demo report for "theater", built from a manual pull on 3 Dec 2026, so the app
 * can be shown before API keys are added. Live reports replace it once keys exist.
 */
const lib = "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=IN&view_all_page_id=100994072222325&search_type=page&media_type=all";
const ad = (text: string, format: MetaAd["format"], started: string, collab: boolean, destination = "Own website"): MetaAd => ({
  id: text.slice(0, 12), page: "Theater", text, cta: "Shop now", link: "https://theater.xyz", destination, format, started, collab, variants: null, url: lib,
});

export const DEMO: Report = {
  slug: "theater",
  name: "Theater",
  demo: true,
  updatedAt: "2026-12-03T08:00:00.000Z",
  profile: {
    name: "Theater",
    domain: "theater.xyz",
    facebookPage: "https://www.facebook.com/theater.xyz",
    instagram: "@theater.xyz",
    category: "Women's footwear, bags, stockings and perfumes (mass-premium)",
    city: "Chandigarh",
    founded: "2021",
    description: "Design-led, mass-premium western fashion accessories brand, digital-first and expanding offline.",
    founders: [
      { name: "Sarthak Aggarwal", role: "Co-founder & CEO" },
      { name: "Vikram Jain", role: "Co-founder" },
      { name: "Karan Jain", role: "Co-founder" },
      { name: "Shruti Aggarwal", role: "Co-founder" },
    ],
    funding: [
      { date: "2026-09", round: "Series A", amount: "₹75 Cr", investors: ["Niveshaay", "Physis Capital", "Prath Ventures"], source: "https://yourstory.com/2026/09/fashion-brand-theater-raises-rs-75-cr-in-series-a-led-by-niveshaay" },
      { date: "2024-09", round: "Pre-Series A", amount: "$1.5M", investors: ["Prath Ventures"], source: null },
    ],
    totalFunding: "~$10.7M (Tracxn)",
    financials: [{ fy: "FY25", revenue: "₹33.35 Cr", adSpend: null, netResult: "−₹3.0 Cr", source: "https://inc42.com/company/theater/financials/" }],
    competitors: [
      { name: "Zouk", why: "D2C bags, gifting-led offers" },
      { name: "Miraggio", why: "Mass-premium handbags" },
      { name: "BellaVita", why: "Perfumes, bundles" },
      { name: "Tresmode", why: "Women's footwear" },
      { name: "Truffle Collection", why: "Women's footwear" },
    ],
    sources: [
      { title: "YourStory: Theater raises Rs 75 Cr Series A", url: "https://yourstory.com/2026/09/fashion-brand-theater-raises-rs-75-cr-in-series-a-led-by-niveshaay" },
      { title: "Inc42: Theater financials", url: "https://inc42.com/company/theater/financials/" },
    ],
  },
  meta: {
    source: lib,
    fetched: 1200,
    sampled: 30,
    capped: false,
    videoPct: 80,
    carouselPct: 0,
    collabPct: 47,
    fresh30Pct: 17,
    oldest: "2026-05-29",
    destinations: [
      { label: "Own website", count: 26 },
      { label: "No link shown", count: 3 },
      { label: "Marketplace", count: 1 },
    ],
    offers: [
      { label: "No offer in copy", count: 27 },
      { label: "Free gift / shipping", count: 2 },
      { label: "Sale event", count: 1 },
    ],
    ads: [
      ad("The bestseller that sold out in 48 hours. Back in stock now. Limited pairs only. Meet Kai.", "video", "2026-11-16", false),
      ad("Some women build the outfit around the shoe. This is a formal announcement that we support this.", "video", "2026-09-19", false),
      ad("Your \"how is she not freezing\" secret. Premium faux-fur lining + stretch fit.", "video", "2026-10-04", false),
      ad("Some love stories start with a shoebox — she actually chose me.", "video", "2026-11-18", true),
      ad("Here's my annual Theater shoe/bag haul — all under a budget!", "video", "2026-09-19", true),
      ad("Every outfit you're planning this season starts with the right shoes. Shop Theater on Myntra.", "image", "2026-05-29", false, "Marketplace"),
    ],
    libraryUrl: lib,
  },
  google: {
    query: "theater.xyz",
    total: 200,
    text: 32,
    image: 54,
    video: 26,
    recent: [],
    transparencyUrl: "https://adstransparency.google.com/?region=IN&domain=theater.xyz",
  },
  teardown: {
    headline: "The loudest brand on Meta in its category, and the quietest on discounts.",
    summary:
      "Theater runs about 1,200 live Meta ads on FY25 revenue of ₹33 Cr, roughly twice Zouk's ad count on a quarter of its revenue. It sells on design, scarcity and creators rather than price, while its Google footprint is a third of its bag and perfume rivals'.",
    findings: [
      { title: "Creative volume far above its size", body: "About 36 live Meta ads per crore of FY25 revenue, against about 5 for Zouk and 2 for BellaVita. Ad count is effort, not spend, but it points to aggressive creative testing." },
      { title: "Creators carry the message", body: "47% of the top 30 ads run as creator collabs, the highest in its peer set, and 80% are video." },
      { title: "No price in the copy", body: "None of the top 30 ads leads with a discount, while every rival leads with BOGO, bundles or sales. The site does show sale prices." },
      { title: "Winter batch is ageing", body: "14 of the top 30 ads launched on 19 Sep and only 17% are from the last 30 days." },
    ],
    tests: [
      { title: "Capture Meta-created demand on Google", body: "Category search and Shopping for 'fur stockings' and 'mary jane heels' could recover intent that may leak to marketplaces." },
      { title: "Refresh for gifting", body: "A December batch around gifts for him and her, before the September creatives fatigue." },
      { title: "One value-anchored variant", body: "'Under ₹1,500' framing to test price sensitivity without discounting." },
      { title: "Quick commerce for last-minute gifts", body: "Stockings and perfumes suit Blinkit and Zepto; no top ad links there yet." },
    ],
  },
};
