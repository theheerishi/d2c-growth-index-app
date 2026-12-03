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

const mem: Map<string, Report> = ((globalThis as any).__reports ??= new Map());

export async function getReport(slug: string): Promise<Report | null> {
  const c = db();
  if (!c) return mem.get(slug) ?? null;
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
  const { data } = await c.from("reports").select("slug,name,updated_at").order("updated_at", { ascending: false }).limit(n);
  return (data ?? []).map((d: any) => ({ slug: d.slug, name: d.name, updatedAt: d.updated_at }));
}
