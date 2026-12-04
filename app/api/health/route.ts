import { aiProvider } from "@/lib/ai";
import { storeStatus } from "@/lib/store";

export const dynamic = "force-dynamic";

// Which services are configured and whether the database answers. No secrets.
export async function GET() {
  const has = (k: string) => !!process.env[k];
  return Response.json({
    ai: aiProvider(),
    apify: has("APIFY_TOKEN"),
    serpapi: has("SERPAPI_KEY"),
    accessCode: has("ACCESS_CODE"),
    store: await storeStatus(),
  });
}
