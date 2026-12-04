export type Source = { title: string; url: string };

export type FundingRound = {
  date: string | null;
  round: string | null;
  amount: string | null;
  investors: string[];
  source: string | null;
};

export type Financial = {
  fy: string;
  revenue: string | null;
  adSpend: string | null;
  netResult: string | null;
  source: string | null;
};

export type Profile = {
  name: string;
  domain: string | null;
  facebookPage: string | null;
  instagram: string | null;
  category: string | null;
  city: string | null;
  founded: string | null;
  description: string | null;
  founders: { name: string; role: string | null }[];
  funding: FundingRound[];
  totalFunding: string | null;
  financials: Financial[];
  competitors: { name: string; why: string | null }[];
  sources: Source[];
};

export type AdFormat = "video" | "image" | "carousel" | "dynamic" | "other";

export type MetaAd = {
  id: string;
  page: string | null;
  text: string;
  cta: string | null;
  link: string | null;
  destination: string;
  format: AdFormat;
  started: string | null; // ISO date
  collab: boolean;
  variants: number | null;
  url: string;
};

export type Count = { label: string; count: number };

export type MetaReport = {
  source: string;
  fetched: number;
  sampled?: number; // ads the shares are computed from, when fewer than fetched
  capped: boolean;
  videoPct: number;
  carouselPct: number;
  collabPct: number;
  fresh30Pct: number;
  oldest: string | null;
  destinations: Count[];
  offers: Count[];
  ads: MetaAd[];
  libraryUrl: string;
};

export type GoogleReport = {
  query: string;
  total: number | null;
  text: number | null;
  image: number | null;
  video: number | null;
  recent: { format: string; firstShown: string | null; lastShown: string | null; days: number | null; link: string | null }[];
  transparencyUrl: string;
};

export type Teardown = {
  headline: string;
  summary: string;
  findings: { title: string; body: string }[];
  tests: { title: string; body: string }[];
};

export type Step = "profile" | "meta" | "google" | "teardown";

export type Report = {
  slug: string;
  name: string;
  profile?: Profile;
  meta?: MetaReport;
  google?: GoogleReport;
  teardown?: Teardown;
  errors?: Partial<Record<Step, string>>;
  updatedAt?: string;
  demo?: boolean;
  curated?: string; // date a person checked this report by hand
};
