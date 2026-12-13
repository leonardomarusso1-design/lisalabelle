-- Lisa La Belle: frete, medidas, fotos da cor e remetente.
-- Rode no SQL Editor do projeto Supabase da loja.
-- Pode rodar de novo: só acrescenta o que ainda não existe.
-- Não apaga arquivos de foto e não compra etiqueta no Melhor Envio.

alter table public.products add column if not exists weight_kg numeric(8,3);
alter table public.products add column if not exists height_cm numeric(6,1);
alter table public.products add column if not exists width_cm numeric(6,1);
alter table public.products add column if not exists length_cm numeric(6,1);
alter table public.products add column if not exists color_swatches jsonb not null default '{}'::jsonb;
alter table public.products add column if not exists composition text not null default '';
alter table public.products add column if not exists care text not null default '';

alter table public.orders add column if not exists freight_service text not null default '';
alter table public.orders add column if not exists freight_carrier text not null default '';
alter table public.orders add column if not exists freight_days integer;
alter table public.orders add column if not exists freight_service_id integer;
alter table public.orders add column if not exists freight_packages jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists melhor_envio_cart_id text;
alter table public.orders add column if not exists melhor_envio_cart_ids jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists shipping_status text not null default '';

do $$ begin
  alter table public.products add constraint products_weight_kg_check
    check (weight_kg is null or (weight_kg > 0 and weight_kg <= 30));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.products add constraint products_height_cm_check
    check (height_cm is null or (height_cm > 0 and height_cm <= 200));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.products add constraint products_width_cm_check
    check (width_cm is null or (width_cm > 0 and width_cm <= 200));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.products add constraint products_length_cm_check
    check (length_cm is null or (length_cm > 0 and length_cm <= 200));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.orders add constraint orders_freight_days_check
    check (freight_days is null or freight_days >= 0);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.orders add constraint orders_freight_service_id_check
    check (freight_service_id is null or freight_service_id > 0);
exception when duplicate_object then null;
end $$;

insert into public.store_settings (key, value) values
  ('cep_origem', ''),
  ('free_shipping_min_cents', ''),
  ('remetente_nome', ''),
  ('remetente_telefone', ''),
  ('remetente_email', ''),
  ('remetente_documento', ''),
  ('remetente_endereco', ''),
  ('remetente_numero', ''),
  ('remetente_complemento', ''),
  ('remetente_bairro', ''),
  ('remetente_cidade', ''),
  ('remetente_uf', '')
on conflict (key) do nothing;

-- verde.webp é um verde-limão que não combina com verde-2 e verde-3.
-- A foto principal da cor Verde passa a ser verde-2.webp. Os arquivos continuam no site.
update public.product_images as img
set position = case img.url
  when '/fotos/short/verde-2.webp' then 0
  when '/fotos/short/verde-3.webp' then 1
  when '/fotos/short/verde.webp' then 2
  else img.position
end
where img.url in (
  '/fotos/short/verde.webp',
  '/fotos/short/verde-2.webp',
  '/fotos/short/verde-3.webp'
)
and exists (
  select 1
  from public.product_images atual
  where atual.url = '/fotos/short/verde.webp'
    and atual.position = 0
    and atual.product_id = img.product_id
);

update public.products
set
  composition = case when composition = '' then 'Tactel' else composition end,
  care = case when care = '' then 'Lavar à máquina com água fria, sem alvejante, e secar à sombra.' else care end,
  color_swatches = case
    when coalesce(color_swatches ->> 'Verde', '') = ''
      then color_swatches || '{"Verde":"#2A8F4A"}'::jsonb
    else color_swatches
  end
where slug = 'SM01';
