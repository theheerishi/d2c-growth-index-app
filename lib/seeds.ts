import type { Report } from "./types";
import { SEEDS } from "@/data/reports";

/**
 * Hand-checked reports kept in the repo (data/reports/*.json). They load first,
 * never get overwritten by live research, and show a "Hand-checked" tag.
 */
const bySlug = new Map<string, Report>(SEEDS.map((r) => [r.slug, r]));

export const getSeed = (slug: string): Report | null => bySlug.get(slug) ?? null;

export const listSeeds = () =>
  SEEDS.map((r) => ({ slug: r.slug, name: r.name, category: r.profile?.category ?? null, curated: r.curated ?? r.updatedAt ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
