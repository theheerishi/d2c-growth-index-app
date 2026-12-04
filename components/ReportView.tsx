"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Report, Step, Count } from "@/lib/types";
import { slugify, safeHref } from "@/lib/util";

type Status = "idle" | "run" | "ok" | "err";
const LABEL: Record<Step, string> = { profile: "Profile & funding", meta: "Meta ads", google: "Google ads", teardown: "Teardown" };
const STALE_DAYS = 7;

function fmtDate(d?: string | null) {
  if (!d) return "—";
  const x = new Date(d);
  return isNaN(x.getTime()) ? d : x.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function Bars({ rows, total }: { rows: Count[]; total: number }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar" key={r.label}>
          <span>{r.label}</span>
          <div className="tr"><div className="f" style={{ width: `${(100 * r.count) / max}%` }} /></div>
          <span className="v">{total ? Math.round((100 * r.count) / total) : 0}%</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportView({ slug, name, initial, live }: { slug: string; name: string; initial: Report | null; live: boolean }) {
  const [report, setReport] = useState<Report | null>(initial);
  const [status, setStatus] = useState<Record<Step, Status>>({
    profile: initial?.profile ? "ok" : "idle",
    meta: initial?.meta ? "ok" : "idle",
    google: initial?.google ? "ok" : "idle",
    teardown: initial?.teardown ? "ok" : "idle",
  });
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");
  const [fatal, setFatal] = useState<string | null>(null);
  const started = useRef(false);

  const call = useCallback(
    async (step: Step): Promise<boolean> => {
      setStatus((s) => ({ ...s, [step]: "run" }));
      const res = await fetch("/api/step", {
        method: "POST",
        headers: { "content-type": "application/json", "x-access-code": localStorage.getItem("gi_code") ?? "" },
        body: JSON.stringify({ slug, name, step }),
      }).catch(() => null);
      if (!res) { setStatus((s) => ({ ...s, [step]: "err" })); return false; }
      if (res.status === 401) { setNeedCode(true); setStatus((s) => ({ ...s, [step]: "idle" })); return false; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setFatal(data.error ?? "Something went wrong."); setStatus((s) => ({ ...s, [step]: "err" })); return false; }
      setReport(data);
      setStatus((s) => ({ ...s, [step]: data.errors?.[step] ? "err" : "ok" }));
      return !data.errors?.[step];
    },
    [slug, name]
  );

  const runAll = useCallback(async (force = false) => {
    setFatal(null);
    const r = report;
    // A new profile brings the domain and Facebook page, so ads are re-pulled with them.
    let newProfile = false;
    if (force || !r?.profile || r?.errors?.profile) newProfile = await call("profile");
    const redo = (k: "meta" | "google") => force || newProfile || !r?.[k] || !!r?.errors?.[k];
    const jobs: Promise<boolean>[] = [];
    if (redo("meta")) jobs.push(call("meta"));
    if (redo("google")) jobs.push(call("google"));
    await Promise.all(jobs);
    const fresh = await fetch(`/api/report/${slug}`).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (fresh) setReport(fresh);
    if (force || newProfile || jobs.length || !r?.teardown || r?.errors?.teardown) await call("teardown");
  }, [report, call, slug]);

  useEffect(() => {
    if (started.current || !live) return;
    const complete = initial?.profile && initial?.meta && initial?.google && initial?.teardown && !Object.keys(initial?.errors ?? {}).length;
    if (!complete) { started.current = true; runAll(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const p = report?.profile;
  const m = report?.meta;
  const g = report?.google;
  const t = report?.teardown;
  const running = Object.values(status).includes("run");
  const stale = report?.updatedAt && Date.now() - new Date(report.updatedAt).getTime() > STALE_DAYS * 864e5;

  if (!live && !report) {
    return (
      <header className="hero">
        <h1>{name}</h1>
        <div className="banner">We haven't covered this brand yet, and open search isn't switched on. <Link href="/">Browse the hand-checked reports →</Link></div>
      </header>
    );
  }

  return (
    <>
      <header className="hero">
        <span className="kicker">{[p?.category, p?.city, p?.founded && `Founded ${p.founded}`].filter(Boolean).join(" · ") || "Brand report"}</span>
        <h1>{report?.name ?? name}</h1>
        <p className="lede">{t?.headline || p?.description || "Researching this brand's marketing…"}</p>
        <div className="meta">
          {p?.domain && <a href={`https://${p.domain}`} target="_blank" rel="noopener">{p.domain}</a>}
          {p?.instagram && <span>{p.instagram}</span>}
          {safeHref(p?.facebookPage) && <a href={p!.facebookPage!} target="_blank" rel="noopener">Facebook page</a>}
          {report?.updatedAt && <span>· Updated {fmtDate(report.updatedAt)}</span>}
          {report?.demo && <span className="tag hot">Demo data · 3 Dec 2026</span>}
          {report?.curated && <span className="tag hot">Hand-checked · {fmtDate(report.curated)}</span>}
        </div>
        <div className="progress">
          {(Object.keys(LABEL) as Step[]).map((s) => (
            <span key={s} className={`pstep ${status[s]}`} title={report?.errors?.[s] ?? ""}><i className="d" />{LABEL[s]}</span>
          ))}
          {live && !report?.demo && !report?.curated && (
            <button className="btn ghost" disabled={running} onClick={() => runAll(true)}>{running ? "Working…" : stale ? "Refresh (data is over a week old)" : "Refresh"}</button>
          )}
        </div>
        {needCode && (
          <form className="search" onSubmit={(e) => { e.preventDefault(); localStorage.setItem("gi_code", code); setNeedCode(false); runAll(false); }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Beta access code" aria-label="Access code" />
            <button className="btn" type="submit">Continue</button>
          </form>
        )}
        {fatal && <p className="err">{fatal}</p>}
      </header>

      <div className="kpis">
        <div className="kpi"><div className="kl">Live Meta ads (India)</div><div className="kv">{m ? `${m.sampled ? "~" : ""}${m.fetched.toLocaleString("en-IN")}${m.capped ? "+" : ""}` : "—"}</div><div className="ks">{m?.sampled ? `Shares below from the top ${m.sampled}` : m?.capped ? "Capped at our pull limit" : "Active today"}</div></div>
        <div className="kpi"><div className="kl">Video share</div><div className="kv">{m ? `${m.videoPct}%` : "—"}</div><div className="ks">Of live Meta ads</div></div>
        <div className="kpi"><div className="kl">Creator collabs</div><div className="kv">{m ? `${m.collabPct}%` : "—"}</div><div className="ks">Run with a creator</div></div>
        <div className="kpi"><div className="kl">New in last 30 days</div><div className="kv">{m ? `${m.fresh30Pct}%` : "—"}</div><div className="ks">Creative freshness</div></div>
        <div className="kpi"><div className="kl">Google ads (all time)</div><div className="kv">{g?.total != null ? `~${g.total}` : "—"}</div><div className="ks">Search, display, YouTube</div></div>
        <div className="kpi"><div className="kl">Total funding</div><div className="kv" style={{ fontSize: "clamp(26px,3vw,36px)" }}>{p?.totalFunding ?? (p?.funding?.[0]?.amount ? `Last: ${p.funding[0].amount}` : "—")}</div><div className="ks">From press coverage</div></div>
      </div>

      {t && (
        <section id="teardown">
          <span className="num">01 · The read</span>
          <h2>What stands out</h2>
          <p className="callout">{t.summary}</p>
          <div className="cards" style={{ marginTop: 28 }}>
            {t.findings.map((f, i) => (
              <div className="card" key={i}><b>{f.title}</b><span style={{ color: "var(--muted)", lineHeight: 1.55 }}>{f.body}</span></div>
            ))}
          </div>
        </section>
      )}
      {!t && status.teardown === "run" && <section><div className="skeleton" /></section>}

      <section id="money">
        <span className="num">02 · Money</span>
        <h2>Funding and filed numbers</h2>
        <p className="dek">Rounds and annual figures as reported in the press and company filings. Ad spend appears only where a filing breaks it out; it is never estimated here.</p>
        {!p && (status.profile === "run" ? <div className="skeleton" /> : <p className="hint">{report?.errors?.profile ?? "Not researched yet."}</p>)}
        {p && (
          <div className="grid2">
            <div>
              <p className="h3">Funding rounds</p>
              {p.funding.length ? (
                <div className="tw"><table><thead><tr><th>Date</th><th>Round</th><th>Amount</th><th>Investors</th></tr></thead><tbody>
                  {p.funding.map((f, i) => (
                    <tr key={i}><td>{f.date ?? "—"}</td><td>{f.round ?? "—"}</td><td>{safeHref(f.source) ? <a href={f.source!} target="_blank" rel="noopener">{f.amount ?? "—"}</a> : f.amount ?? "—"}</td><td>{f.investors?.join(", ") || "—"}</td></tr>
                  ))}
                </tbody></table></div>
              ) : <p className="hint">No funding rounds found in public sources.</p>}
            </div>
            <div>
              <p className="h3">Financials (from filings)</p>
              {p.financials.length ? (
                <div className="tw"><table><thead><tr><th>Year</th><th>Revenue</th><th>Ad spend</th><th>Net</th></tr></thead><tbody>
                  {p.financials.map((f, i) => (
                    <tr key={i}><td>{safeHref(f.source) ? <a href={f.source!} target="_blank" rel="noopener">{f.fy}</a> : f.fy}</td><td>{f.revenue ?? "—"}</td><td>{f.adSpend ?? "Not reported"}</td><td>{f.netResult ?? "—"}</td></tr>
                  ))}
                </tbody></table></div>
              ) : <p className="hint">No filed financials found.</p>}
              {p.founders.length > 0 && <p className="hint" style={{ marginTop: 16 }}>Founders: {p.founders.map((f) => f.name + (f.role ? ` (${f.role})` : "")).join(", ")}</p>}
            </div>
          </div>
        )}
      </section>

      <section id="meta">
        <span className="num">03 · Meta</span>
        <h2>Live ads on Facebook and Instagram</h2>
        <p className="dek">From Meta's Ad Library, India, sorted by reach. Shares are of the ads pulled. Offer types come from the ad copy.</p>
        {!m && (status.meta === "run" ? <div className="skeleton" /> : <p className="hint">{report?.errors?.meta ?? "Not pulled yet."}</p>)}
        {m && (
          <>
            <div className="grid2">
              <div><p className="h3">Where the click goes</p><Bars rows={m.destinations} total={m.sampled ?? m.fetched} /></div>
              <div><p className="h3">Offer in the copy</p><Bars rows={m.offers} total={m.sampled ?? m.fetched} /></div>
            </div>
            <p className="h3" style={{ marginTop: 36 }}>Top ads</p>
            <div className="cards">
              {m.ads.slice(0, 12).map((a) => (
                <div className="card" key={a.id}>
                  <div className="meta"><span className="tag">{a.format}</span>{a.collab && <span className="tag hot">creator</span>}<span>{a.destination}</span></div>
                  <q>{a.text.length > 160 ? a.text.slice(0, 157) + "…" : a.text || "(no copy)"}</q>
                  <div className="meta"><span>Live since {fmtDate(a.started)}</span><a href={a.url} target="_blank" rel="noopener">See the ad ↗</a></div>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 16 }}><a className="btn ghost" href={m.libraryUrl} target="_blank" rel="noopener">Open in Meta Ad Library ↗</a></p>
          </>
        )}
      </section>

      <section id="google">
        <span className="num">04 · Google</span>
        <h2>Google and YouTube footprint</h2>
        <p className="dek">Ads ever shown in India per Google's Ads Transparency Center (all time). Google publishes no spend for commercial ads.</p>
        {!g && (status.google === "run" ? <div className="skeleton" /> : <p className="hint">{report?.errors?.google ?? "Not pulled yet."}</p>)}
        {g && (
          <>
            <div className="kpis">
              <div className="kpi"><div className="kl">All formats</div><div className="kv">{g.total ?? "—"}</div></div>
              <div className="kpi"><div className="kl">Search / text</div><div className="kv">{g.text ?? "—"}</div></div>
              <div className="kpi"><div className="kl">Image / display</div><div className="kv">{g.image ?? "—"}</div></div>
              <div className="kpi"><div className="kl">YouTube / video</div><div className="kv">{g.video ?? "—"}</div></div>
            </div>
            <p style={{ marginTop: 16 }}><a className="btn ghost" href={g.transparencyUrl} target="_blank" rel="noopener">Open in Google Ads Transparency ↗</a></p>
          </>
        )}
      </section>

      {t && t.tests.length > 0 && (
        <section id="tests">
          <span className="num">05 · Next moves</span>
          <h2>What a growth team could test</h2>
          <p className="dek">Hypotheses from public data. The team will know what converts; this can't.</p>
          <ol className="tests">{t.tests.map((x, i) => <li key={i}><div><b>{x.title}</b><p>{x.body}</p></div></li>)}</ol>
        </section>
      )}

      {p && p.competitors.length > 0 && (
        <section id="competitors">
          <span className="num">06 · Competitors</span>
          <h2>Compare with</h2>
          <div className="chips">
            {p.competitors.map((c) => (
              <Link key={c.name} className="chip" href={`/brand/${slugify(c.name)}?name=${encodeURIComponent(c.name)}`} title={c.why ?? ""}>{c.name} →</Link>
            ))}
          </div>
        </section>
      )}

      {p && p.sources.length > 0 && (
        <section id="sources">
          <span className="num">Sources</span>
          <ul style={{ color: "var(--muted)", lineHeight: 1.8, paddingLeft: 18 }}>
            {p.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener">{s.title || s.url}</a></li>)}
          </ul>
        </section>
      )}
    </>
  );
}
