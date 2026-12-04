import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import { listRecent } from "@/lib/store";
import { isLive } from "@/lib/pipeline";
import { listSeeds } from "@/lib/seeds";

export const dynamic = "force-dynamic";

export default async function Home() {
  const live = isLive();
  const seeds = listSeeds();
  const seedSlugs = new Set(seeds.map((s) => s.slug));
  const recent = live ? (await listRecent(12).catch(() => [])).filter((r) => !seedSlugs.has(r.slug)) : [];
  const fmt = (d: string) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
  return (
    <>
      <header className="hero">
        <span className="kicker">Marketing intelligence for Indian D2C</span>
        <h1>See how any brand <em>buys</em> its growth.</h1>
        <p className="lede">Type a brand. Get its live Meta and Google ads, funding, filed ad spend, competitors and a teardown of what's working, in about two minutes.</p>
        <SearchBox examples={live ? ["Zouk", "The Whole Truth", "Snitch", "Minimalist"] : seeds.slice(0, 4).map((s) => s.name)} />
        {!live && <div className="banner">Open search switches on soon. Until then, browse the hand-checked reports below.</div>}
      </header>
      {seeds.length > 0 && (
        <section>
          <span className="num">Checked by hand</span>
          <h2>Brand teardowns</h2>
          <div className="recent">
            {seeds.map((r) => (
              <Link key={r.slug} href={`/brand/${r.slug}?name=${encodeURIComponent(r.name)}`}>
                <b>{r.name}</b>
                <span className="hint">{r.category ? r.category + " · " : ""}Checked {fmt(r.curated)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {recent.length > 0 && (
        <section>
          <span className="num">Recently analysed</span>
          <h2>Reports</h2>
          <div className="recent">
            {recent.map((r) => (
              <Link key={r.slug} href={`/brand/${r.slug}?name=${encodeURIComponent(r.name)}`}>
                <b>{r.name}</b>
                <span className="hint">Updated {fmt(r.updatedAt)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
