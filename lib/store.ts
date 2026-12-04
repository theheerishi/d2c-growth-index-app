import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Report } from "./types";

/**
 * Reports are cached in Supabase (table `reports`, see supabase.sql) so a brand
 * is only researched once per refresh. Without Supabase keys it falls back to
 * an in-memory map, which works locally but does not persist on Vercel.
 */
let client: SupabaseClient | null = null;
function db(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!client) client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/**
 * Creates the table on first use with the Postgres URL the Vercel–Supabase
 * integration adds, so no one has to run supabase.sql by hand.
 */
let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!url) return Promise.resolve();
  ready ??= (async () => {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { ssl: "require", max: 1, prepare: false });
    try {
      await sql.unsafe(`create table if not exists public.reports (slug text primary key, name text not null, data jsonb not null, updated_at timestamptz not null default now());
create index if not exists reports_updated_at_idx on public.reports (updated_at desc);
alter table public.reports enable row level security;`);
    } finally {
      await sql.end({ timeout: 5 });
    }
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

const mem: Map<string, Report> = ((globalThis as any).__reports ??= new Map());

export async function getReport(slug: string): Promise<Report | null> {
  const c = db();
  if (!c) return mem.get(slug) ?? null;
  await ensureTable();
  const { data, error } = await c.from("reports").select("data").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Database read failed: " + error.message);
  return (data?.data as Report) ?? null;
}

export async function saveReport(r: Report): Promise<void> {
  r.updatedAt = new Date().toISOString();
  const c = db();
  if (!c) {
    mem.set(r.slug, r);
    return;
  }
  await ensureTable();
  const { error } = await c
    .from("reports")
    .upsert({ slug: r.slug, name: r.name, data: r, updated_at: r.updatedAt });
  if (error) throw new Error("Database write failed: " + error.message);
}

export async function listRecent(n = 12): Promise<{ slug: string; name: string; updatedAt: string }[]> {
  const c = db();
  if (!c) {
    return [...mem.values()]
      .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
      .slice(0, n)
      .map((r) => ({ slug: r.slug, name: r.name, updatedAt: r.updatedAt ?? "" }));
  }
  await ensureTable().catch(() => {});
  const { data } = await c.from("reports").select("slug,name,updated_at").order("updated_at", { ascending: false }).limit(n);
  return (data ?? []).map((d: any) => ({ slug: d.slug, name: d.name, updatedAt: d.updated_at }));
}

export async function storeStatus(): Promise<{ kind: string; ok: boolean; detail?: string }> {
  const c = db();
  if (!c) return { kind: "memory", ok: false, detail: `SUPABASE_URL ${process.env.SUPABASE_URL ? "set" : "missing"}, SUPABASE_SERVICE_ROLE_KEY ${process.env.SUPABASE_SERVICE_ROLE_KEY ? "set" : "missing"}` };
  try {
    await ensureTable();
    const { count, error } = await c.from("reports").select("slug", { count: "exact", head: true });
    if (error) return { kind: "supabase", ok: false, detail: error.message };
    return { kind: "supabase", ok: true, detail: `${count ?? 0} reports` };
  } catch (e: any) {
    return { kind: "supabase", ok: false, detail: String(e?.message ?? e).slice(0, 200) };
  }
}
