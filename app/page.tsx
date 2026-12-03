import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import { listRecent } from "@/lib/store";
import { isLive } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export default async function Home() {
  const live = isLive();
  const recent = live ? await listRecent(12).catch(() => []) : [{ slug: "theater", name: "Theater", updatedAt: "2026-12-03" }];
  return (
    <>
      <header className="hero">
        <span className="kicker">Marketing intelligence for Indian D2C</span>
        <h1>See how any brand <em>buys</em> its growth.</h1>
        <p className="lede">Type a brand. Get its live Meta and Google ads, funding, filed ad spend, competitors and a teardown of what's working, in about two minutes.</p>
        <SearchBox examples={live ? ["Zouk", "The Whole Truth", "Snitch", "Minimalist"] : ["Theater"]} />
        {!live && <div className="banner">Demo mode: only the Theater report is available until API keys are added.</div>}
      </header>
      {recent.length > 0 && (
        <section>
          <span className="num">Recently analysed</span>
          <h2>Reports</h2>
          <div className="recent">
            {recent.map((r) => (
              <Link key={r.slug} href={`/brand/${r.slug}?name=${encodeURIComponent(r.name)}`}>
                <b>{r.name}</b>
                <span className="hint">Updated {r.updatedAt ? new Date(r.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
