import { NextRequest, NextResponse } from "next/server";
import { runStep } from "@/lib/pipeline";
import { slugify } from "@/lib/util";
import type { Step } from "@/lib/types";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const STEPS: Step[] = ["profile", "meta", "google", "teardown"];

export async function POST(req: NextRequest) {
  // Optional gate while in private beta: set ACCESS_CODE in Vercel.
  const code = process.env.ACCESS_CODE;
  if (code && req.headers.get("x-access-code") !== code) {
    return NextResponse.json({ error: "access_code" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 80);
  const step = body.step as Step;
  if (!name || !STEPS.includes(step)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const slug = slugify(body.slug ?? name);
  try {
    const report = await runStep(slug, name, step);
    return NextResponse.json(report);
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message ?? e) }, { status: 500 });
  }
}
