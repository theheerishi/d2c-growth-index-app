# D2C Growth Index (app)

Type any Indian D2C brand and get its marketing on one page:

- **Profile & money:** category, founders, funding rounds and filed revenue / ad spend, researched live by Claude with web search (sources linked).
- **Meta ads:** live ads from Meta's Ad Library (India) via an Apify scraper: format mix, creator collabs, where clicks go, offer types, freshness, and links to each ad.
- **Google ads:** footprint from Google's Ads Transparency Center via SerpApi, split by search, display and YouTube.
- **Teardown:** what stands out and what a growth team could test, written by Claude from the collected data only.
- **Competitors:** one click to run the same report on a rival.

Reports are cached in Supabase, so a brand costs money only the first time and on refresh.

Without API keys the app runs in **demo mode** with one report (Theater).

## Run it on Vercel

1. **Accounts and keys** (about 15 minutes)
   | Service | Where to get the key | Env var |
   |---|---|---|
   | Anthropic | console.anthropic.com → API keys (add billing credit) | `ANTHROPIC_API_KEY` |
   | Apify | apify.com → Settings → API & Integrations | `APIFY_TOKEN` |
   | SerpApi | serpapi.com → Dashboard | `SERPAPI_KEY` |
   | Supabase | supabase.com → new project → Project settings → API (URL + `service_role` key) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
2. **Database:** in Supabase, open SQL Editor, paste `supabase.sql`, run it.
3. **Deploy:** vercel.com → Add New → Project → import this GitHub repo → add the env vars above → Deploy.
4. **Optional private beta:** set `ACCESS_CODE`; the app then asks visitors for the code before running new research. Cached reports stay public.

## Costs (rough, per new brand)

- Claude (profile research with web search + teardown): a few cents to ~$0.30
- Apify Meta pull (up to 300 ads): under $0.30
- SerpApi: 4 searches
- Vercel, Supabase: free tiers to start

## Notes and limits

- Meta and Google don't publish spend for commercial ads in India. Ad spend shows only where a company filing reports it.
- Ad creatives stay on Meta and Google: the app links to each ad rather than copying images or video.
- Scraping Meta's Ad Library through third-party actors sits in a grey area of Meta's terms; review before scaling.
- `lib/meta.ts` reads several field spellings because scraper output varies by actor; check the first live run and adjust if a field comes back empty.

## Local development

```
cp .env.example .env.local   # fill in keys, or leave empty for demo mode
npm install
npm run dev
```

## Free mode and hand-checked reports

- **Gemini instead of Claude.** Leave `ANTHROPIC_API_KEY` empty and set `GEMINI_API_KEY`. The app uses `gemini-3.5-flash-lite`. Gemini 3.x has no search grounding on the free tier, so the profile step runs four Google searches through SerpApi and gives Gemini the results to work from (about 8 SerpApi calls per report in total). On a paid Gemini key, set `GEMINI_GROUNDING=1` to use Google's own grounding instead.
- **Hand-checked reports.** JSON files in `data/reports/`, registered in `data/reports/index.ts`. They load before the cache, are never overwritten by live research, and carry a "Hand-checked" tag.
