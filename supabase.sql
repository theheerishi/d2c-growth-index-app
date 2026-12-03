-- Run once in Supabase: SQL Editor → New query → paste → Run
create table if not exists public.reports (
  slug text primary key,
  name text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists reports_updated_at_idx on public.reports (updated_at desc);
-- The app reads and writes with the service-role key on the server only.
alter table public.reports enable row level security;
