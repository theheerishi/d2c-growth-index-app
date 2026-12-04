// Regression suite for the live app. Read-only: it never starts new research.
// Usage: node tests/regression.mjs [baseUrl]
const BASE = (process.argv[2] || "https://d2c-growth-index-app.vercel.app").replace(/\/$/, "");
const results = [];
const t = async (name, fn) => {
  const t0 = Date.now();
  try {
    const note = await fn();
    results.push({ ok: true, name, ms: Date.now() - t0, note: note ?? "" });
  } catch (e) {
    results.push({ ok: false, name, ms: Date.now() - t0, note: e.message });
  }
};
const assert = (c, m) => { if (!c) throw new Error(m); };
const get = async (p, opts) => {
  const r = await fetch(BASE + p, { redirect: "manual", ...opts });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, text, json, type: r.headers.get("content-type") || "" };
};
const isUrl = (u) => typeof u === "string" && /^https?:\/\/[^\s]+$/.test(u);
const isIso = (d) => d == null || /^\d{4}-\d{2}(-\d{2})?/.test(d);

// Shape and sanity checks shared by every report.
function checkReport(r, { curated = false } = {}) {
  const issues = [];
  const p = r.profile, m = r.meta, g = r.google, td = r.teardown;
  if (!r.slug || !r.name) issues.push("missing slug/name");
  if (curated && !r.curated) issues.push("missing curated date");
  if (r.errors && Object.keys(r.errors).length) issues.push("step errors: " + Object.keys(r.errors).join(","));
  if (!p) issues.push("no profile");
  else {
    if (p.domain && /[/:]/.test(p.domain)) issues.push("domain not bare: " + p.domain);
    for (const f of p.funding ?? []) {
      if (!isIso(f.date)) issues.push("bad funding date " + f.date);
      if (f.source && !isUrl(f.source)) issues.push("bad funding source");
    }
    for (const f of p.financials ?? []) if (f.source && !isUrl(f.source)) issues.push("bad financial source");
    for (const s of p.sources ?? []) if (!isUrl(s.url)) issues.push("bad source url " + s.url);
    if (!(p.sources ?? []).length) issues.push("no sources");
  }
  if (!m) issues.push("no meta");
  else {
    const base = m.sampled ?? m.fetched;
    for (const k of ["videoPct", "collabPct", "fresh30Pct", "carouselPct"])
      if (typeof m[k] !== "number" || m[k] < 0 || m[k] > 100) issues.push(`meta.${k} out of range: ${m[k]}`);
    const destSum = (m.destinations ?? []).reduce((a, c) => a + c.count, 0);
    if (destSum !== base) issues.push(`destinations sum ${destSum} != ${base}`);
    const offerSum = (m.offers ?? []).reduce((a, c) => a + c.count, 0);
    if (offerSum < base) issues.push(`offers sum ${offerSum} < ${base}`);
    if (!isIso(m.oldest)) issues.push("bad oldest date");
    for (const a of m.ads ?? []) {
      if (!isUrl(a.url) || !a.url.includes("facebook.com/ads/library")) issues.push("bad ad url " + a.id);
      if (!isIso(a.started)) issues.push("bad ad date " + a.id);
      if (!["video", "image", "carousel", "dynamic", "other"].includes(a.format)) issues.push("bad format " + a.id);
    }
    if (!isUrl(m.libraryUrl)) issues.push("bad libraryUrl");
  }
  if (!g) issues.push("no google");
  else {
    if (g.total == null) issues.push("google total empty");
    if (g.total != null && [g.text, g.image, g.video].some((x) => x != null && x > g.total)) issues.push("google format count > total");
    if (!isUrl(g.transparencyUrl) || !g.transparencyUrl.includes("domain=")) issues.push("transparency url lacks domain");
  }
  if (!td) issues.push("no teardown");
  else {
    if (!td.headline || td.headline.length > 160) issues.push("headline missing/too long");
    if ((td.findings ?? []).length < 3) issues.push("fewer than 3 findings");
    if ((td.tests ?? []).length < 3) issues.push("fewer than 3 tests");
  }
  return issues;
}

await t("health: all services configured, DB reachable", async () => {
  const r = await get("/api/health");
  assert(r.status === 200, "status " + r.status);
  const h = r.json;
  assert(h.ai, "no AI provider");
  assert(h.apify && h.serpapi && h.accessCode, "missing key: " + JSON.stringify(h));
  assert(h.store.kind === "supabase" && h.store.ok, "store: " + JSON.stringify(h.store));
  return `ai=${h.ai}, ${h.store.detail}`;
});

await t("homepage renders with search and hand-checked list", async () => {
  const r = await get("/");
  assert(r.status === 200, "status " + r.status);
  for (const s of ["See how any brand", "Brand teardowns", "/brand/theater", "/brand/zouk"]) assert(r.text.includes(s), "missing: " + s);
  assert(!/Application error|Internal Server Error/i.test(r.text), "error text on page");
});

for (const [slug, kpi] of [["theater", "1,200"], ["zouk", "650"]]) {
  await t(`/brand/${slug} renders hand-checked report`, async () => {
    const r = await get(`/brand/${slug}`);
    assert(r.status === 200, "status " + r.status);
    assert(r.text.includes("Hand-checked"), "no Hand-checked tag");
    assert(r.text.includes(kpi), "KPI " + kpi + " missing");
    assert(!/<button[^>]*>(Refresh|Working)/.test(r.text), "Refresh button shown on curated report");
  });
  await t(`/api/report/${slug} passes data checks`, async () => {
    const r = await get(`/api/report/${slug}`);
    assert(r.status === 200, "status " + r.status);
    const issues = checkReport(r.json, { curated: true });
    assert(!issues.length, issues.join("; "));
    return `${r.json.meta.ads.length} ads, ${r.json.profile.sources.length} sources`;
  });
}

for (const slug of ["the-whole-truth", "nuuk"]) {
  await t(`live report ${slug} passes data checks`, async () => {
    const r = await get(`/api/report/${slug}`);
    if (r.status === 404) return "not in cache (skipped)";
    assert(r.status === 200, "status " + r.status);
    const issues = checkReport(r.json);
    assert(!issues.length, issues.join("; "));
    return `meta ${r.json.meta.fetched}, google ${r.json.google.total}`;
  });
}

await t("unknown report returns 404 JSON", async () => {
  const r = await get("/api/report/zz-no-such-brand-123");
  assert(r.status === 404 && r.json?.error === "not_found", "got " + r.status);
});

await t("unknown brand page renders without a server error", async () => {
  const r = await get("/brand/zz-no-such-brand-123?name=ZZ");
  assert(r.status === 200, "status " + r.status);
  assert(r.text.includes("ZZ"), "brand name not shown");
});

await t("research API rejects missing access code", async () => {
  const r = await get("/api/step", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Test", step: "profile" }) });
  assert(r.status === 401 && r.json?.error === "access_code", "got " + r.status);
});

await t("research API rejects wrong access code", async () => {
  const r = await get("/api/step", { method: "POST", headers: { "content-type": "application/json", "x-access-code": "wrong-code-xyz" }, body: JSON.stringify({ name: "Test", step: "profile" }) });
  assert(r.status === 401, "got " + r.status);
});

await t("research API refuses GET", async () => {
  const r = await get("/api/step");
  assert(r.status === 405, "got " + r.status);
});

await t("slug with odd characters does not crash", async () => {
  const r = await get("/brand/" + encodeURIComponent("Café & Co!") + "?name=" + encodeURIComponent("Café & Co!"));
  assert(r.status < 500, "status " + r.status);
});

await t("pages respond in under 3s", async () => {
  const times = [];
  for (const p of ["/", "/brand/zouk", "/api/report/theater"]) {
    const t0 = Date.now(); await get(p); times.push(Date.now() - t0);
  }
  assert(Math.max(...times) < 3000, "slow: " + times.join("ms, ") + "ms");
  return times.join("ms, ") + "ms";
});

const pass = results.filter((r) => r.ok).length;
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.note ? "  — " + r.note : ""}  (${r.ms}ms)`);
console.log(`\n${pass}/${results.length} passed against ${BASE}`);
process.exit(pass === results.length ? 0 : 1);
