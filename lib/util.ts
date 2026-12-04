export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);

/** Read the first non-empty value among several dotted paths. */
export function pick(obj: any, ...paths: string[]): any {
  for (const p of paths) {
    const v = p.split(".").reduce((a: any, k) => (a == null ? undefined : a[k]), obj);
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
}

export function toIsoDate(v: any): string | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") {
    const ms = v > 1e12 ? v : v * 1000;
    return new Date(ms).toISOString().slice(0, 10);
  }
  if (/^\d+$/.test(String(v))) return toIsoDate(Number(v));
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

export const hostOf = (url: string | null | undefined): string | null => {
  if (!url) return null;
  try {
    return new URL(url.startsWith("http") ? url : "https://" + url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

export const safeHref = (u: string | null | undefined) =>
  u && /^https?:\/\//i.test(u) ? u : undefined;

/** Pull a JSON object out of model text, preferring a <json> block. */
export function extractJson(text: string): any {
  text = text.replace(/<grounding>[\s\S]*?<\/grounding>/gi, "");
  const tagged = text.match(/<json>([\s\S]*?)<\/json>/i);
  const body = tagged ? tagged[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(body.replace(/^```(?:json)?|```$/g, "").trim());
}

/** Pages a Gemini answer was grounded on (see lib/ai.ts), if any. */
export function extractGrounding(text: string): { title: string; url: string }[] {
  const m = text.match(/<grounding>([\s\S]*?)<\/grounding>/i);
  try { return m ? JSON.parse(m[1]) : []; } catch { return []; }
}

/** Swap characters the display fonts lack (non-breaking hyphens, odd spaces) for plain ones. */
export const cleanText = (s: string): string =>
  s.replace(/[\u2010\u2011\u2012]/g, "-").replace(/[\u00a0\u202f\u2007\u2009]/g, " ");
