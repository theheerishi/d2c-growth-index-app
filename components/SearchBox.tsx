"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { slugify } from "@/lib/util";

export default function SearchBox({ examples }: { examples: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (name: string) => {
    const n = name.trim();
    if (!n) return;
    router.push(`/brand/${slugify(n)}?name=${encodeURIComponent(n)}`);
  };
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <form className="search" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a brand, e.g. Zouk" aria-label="Brand name" autoFocus />
        <button className="btn" type="submit" disabled={!q.trim()}>Analyse</button>
      </form>
      <div className="chips">
        <span className="hint" style={{ alignSelf: "center" }}>Try:</span>
        {examples.map((e) => (
          <button key={e} className="chip" onClick={() => go(e)}>{e}</button>
        ))}
      </div>
    </div>
  );
}
