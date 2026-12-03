import { NextResponse } from "next/server";
import { loadReport } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const report = await loadReport(slug);
  return report ? NextResponse.json(report) : NextResponse.json({ error: "not_found" }, { status: 404 });
}
