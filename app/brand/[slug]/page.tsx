import ReportView from "@/components/ReportView";
import { loadReport, isLive } from "@/lib/pipeline";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ name?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { name } = await searchParams;
  const r = await loadReport(slug).catch(() => null);
  const n = r?.name ?? name ?? slug;
  return {
    title: `${n} · marketing teardown · D2C Growth Index`,
    description: r?.teardown?.headline ?? `Live ads, funding and ad spend for ${n}.`,
  };
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { name } = await searchParams;
  const report = await loadReport(slug).catch(() => null);
  return <ReportView slug={slug} name={report?.name ?? name ?? slug.replace(/-/g, " ")} initial={report} live={isLive()} />;
}
