import { researchProfile } from "./profile";
import { fetchMeta } from "./meta";
import { fetchGoogle } from "./google";
import { writeTeardown } from "./teardown";
import { getReport, saveReport } from "./store";
import { DEMO } from "./demo";
import { aiProvider } from "./ai";
import { getSeed } from "./seeds";
import { cleanText } from "./util";

// Reports saved before text cleaning existed are cleaned on the way out.
const clean = (r: Report): Report => JSON.parse(cleanText(JSON.stringify(r)));
import type { Report, Step } from "./types";

export const isLive = () => aiProvider() !== null;

export async function loadReport(slug: string): Promise<Report | null> {
  const seed = getSeed(slug);
  if (seed) return seed;
  const r = await getReport(slug).catch(() => null);
  if (r) return clean(r);
  if (!isLive() && slug === DEMO.slug) return DEMO;
  return null;
}

/**
 * Runs one step for a brand and stores the result. Steps are separate calls so
 * each fits inside a serverless function's time limit; the browser runs them in
 * order: profile, then meta and google together, then teardown.
 */
export async function runStep(slug: string, name: string, step: Step): Promise<Report> {
  const seed = getSeed(slug);
  if (seed) return seed; // hand-checked reports are never overwritten
  if (!isLive()) {
    if (slug === DEMO.slug) return DEMO;
    throw new Error("Demo mode: add your API keys to research new brands.");
  }
  // Re-read just before writing; meta and google run in parallel, so merge.
  const work = async (r: Report) => {
    switch (step) {
      case "profile":
        return { profile: await researchProfile(name) };
      case "meta":
        return { meta: await fetchMeta(r.profile?.name ?? name, r.profile) };
      case "google":
        return { google: await fetchGoogle(r.profile?.name ?? name, r.profile) };
      case "teardown":
        return { teardown: await writeTeardown(r) };
    }
  };
  const before: Report = (await getReport(slug)) ?? { slug, name };
  let patch: Partial<Report> = {};
  let error: string | null = null;
  try {
    patch = await work(before);
  } catch (e: any) {
    error = String(e?.message ?? e).slice(0, 300);
  }
  const latest: Report = (await getReport(slug)) ?? before;
  const next: Report = { ...latest, ...patch, slug, name: patch.profile?.name ?? latest.profile?.name ?? name };
  next.errors = { ...(latest.errors ?? {}) };
  if (error) next.errors[step] = error;
  else delete next.errors[step];
  await saveReport(next);
  return next;
}
