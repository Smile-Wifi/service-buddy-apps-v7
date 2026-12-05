-- AI Marketing: monthly usage quotas + generated asset history

create table if not exists public.ai_marketing_usage (
  merchant_id text not null,
  month text not null,                 -- e.g. '2026-12'
  captions int not null default 0,
  posters int not null default 0,
  videos int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (merchant_id, month)
);

create table if not exists public.marketing_assets (
  id uuid primary key default gen_random_uuid(),
  merchant_id text not null,
  type text not null check (type in ('poster','video')),
  url text not null,
  prompt text,
  created_at timestamptz not null default now()
);

create index if not exists marketing_assets_merchant_idx
  on public.marketing_assets (merchant_id, created_at desc);

-- Storage bucket for generated posters/videos (public read, service-role write)
insert into storage.buckets (id, name, public)
values ('marketing-assets', 'marketing-assets', true)
on conflict (id) do nothing;