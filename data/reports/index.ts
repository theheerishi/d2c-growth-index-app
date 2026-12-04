import type { Report } from "@/lib/types";
import theater from "./theater.json";
import zouk from "./zouk.json";

// Add each hand-checked report here after saving its JSON in this folder.
export const SEEDS = [theater, zouk] as unknown as Report[];
