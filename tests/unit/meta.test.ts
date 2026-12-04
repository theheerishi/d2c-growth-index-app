// Meta normaliser: mocked Apify output in the Ad Library item shape.
import assert from "node:assert/strict";
import { fetchMeta } from "../../lib/meta";

process.env.APIFY_TOKEN = "x";
const now = Math.floor(Date.now() / 1000);
let items: any[] = [];
(globalThis as any).fetch = async () => ({ ok: true, json: async () => items });

async function main() {
  // 1. Known page and domain: formats, destinations, offers, collabs, template cleanup.
  items = [
    { ad_archive_id: "111", page_name: "Theater", start_date: now - 5 * 86400, collation_count: 3,
      snapshot: { page_name: "Theater", display_format: "VIDEO", body: { text: "The bestseller that sold out in 48 hours." }, link_url: "https://theater.xyz/products/kai", videos: [{}] } },
    { ad_archive_id: "222", page_name: "Theater", start_date: now - 90 * 86400,
      snapshot: { page_name: "simmytmg", display_format: "IMAGE", body: { text: "Buy 1 get 1 free on totes ₹1,599" }, link_url: "https://blinkit.com/prn/x", images: [{}] } },
    { ad_archive_id: "333", page_name: "Theater", start_date: "2026-06-01",
      snapshot: { display_format: "DCO", body: { text: "{{product.brand}} Shop the edit" }, link_url: "https://www.myntra.com/theater" } },
  ];
  const r = await fetchMeta("Theater", { domain: "theater.xyz", facebookPage: "https://www.facebook.com/theater.xyz" } as any);
  assert.equal(r.fetched, 3);
  assert.equal(r.videoPct, 33);
  assert.equal(r.collabPct, 33, "page_name differs from snapshot page = collab");
  const dest = Object.fromEntries(r.destinations.map((d) => [d.label, d.count]));
  assert.deepEqual(dest, { "Own website": 1, "Quick commerce": 1, Marketplace: 1 });
  assert.equal(r.offers.find((o) => o.label === "Buy X get Y")?.count, 1, "BOGO detected");
  assert.equal(r.ads.find((a) => a.id === "333")!.text, "Shop the edit", "template tokens removed");
  assert.equal(r.ads[0].url, "https://www.facebook.com/ads/library/?id=111");

  // 2. Keyword search, brand starting with "The", no domain: picks the right page, infers own site.
  const ad = (id: string, page: string, link: string) => ({ ad_archive_id: id, page_name: page, start_date: now - 86400,
    snapshot: { page_name: page, display_format: "IMAGE", body: { text: "x" }, link_url: link, images: [{}] } });
  items = [
    ad("1", "The Whole Truth Foods", "https://thewholetruthfoods.com/a"),
    ad("2", "The Whole Truth Foods", "https://thewholetruthfoods.com/b"),
    ad("3", "The Whole Truth Foods", "https://www.amazon.in/x"),
    ad("4", "The Souled Store", "https://thesouledstore.com/"),
    ad("5", "The Souled Store", "https://thesouledstore.com/"),
    ad("6", "The Souled Store", "https://thesouledstore.com/"),
  ];
  const k = await fetchMeta("The Whole Truth", null as any);
  assert.equal(k.fetched, 3, "kept only The Whole Truth Foods page");
  assert.equal(k.destinations.find((d) => d.label === "Own website")?.count, 2, "own site inferred from links");
  console.log("meta.test: 10 assertions passed");
}
main().catch((e) => { console.error(e); process.exit(1); });
