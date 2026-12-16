-- Lisa La Belle — melhorias do painel (cupons, banner, preço riscado,
-- ordem de categorias e código de rastreio).
--
-- ATENÇÃO: arquivo apenas SUGERIDO. Ele NÃO foi aplicado no Supabase.
-- Rode no SQL Editor somente com autorização do dono da loja, depois de
-- conferir o projeto. É idempotente (pode rodar de novo) e não apaga dados.

-- Preço antigo riscado (promoção de verdade no card e na página do produto).
alter table public.products
  add column if not exists compare_at_price_cents integer
  check (compare_at_price_cents is null or compare_at_price_cents >= 100);

-- Ordem manual das categorias no menu e na home.
alter table public.categories
  add column if not exists sort_order integer not null default 0;

-- Código de rastreio separado do status de envio em texto livre.
alter table public.orders
  add column if not exists tracking_code text not null default '';

-- Cupons de desconto.
create table if not exists public.coupons (
  id bigint generated always as identity primary key,
  code text not null unique,
  kind text not null check (kind in ('percent', 'fixed')),
  value integer not null check (value > 0), -- percent: 1-90; fixed: centavos
  min_subtotal_cents integer not null default 0 check (min_subtotal_cents >= 0),
  active boolean not null default true,
  expires_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  uses integer not null default 0 check (uses >= 0),
  created_at timestamptz not null default now()
);

-- Banner da home editável pelo painel (uma linha ativa por vez).
create table if not exists public.home_banners (
  id bigint generated always as identity primary key,
  title text not null default '',
  subtitle text not null default '',
  image_url text not null default '',
  link_url text not null default '',
  active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.coupons enable row level security;
alter table public.coupons force row level security;
alter table public.home_banners enable row level security;
alter table public.home_banners force row level security;

grant select, insert, update, delete on public.coupons to service_role;
grant select, insert, update, delete on public.home_banners to service_role;
grant usage, select on sequence public.coupons_id_seq to service_role;
grant usage, select on sequence public.home_banners_id_seq to service_role;

revoke all on public.coupons from anon, authenticated;
revoke all on public.home_banners from anon, authenticated;

-- Depois de rodar: o painel ainda precisa do código que usa estas tabelas
-- (aba Promoções). Cupom só vale se o servidor conferir no checkout —
-- nunca confiar no desconto calculado no navegador.
