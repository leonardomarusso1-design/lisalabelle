-- Lisa La Belle — esquema da loja.
-- Rode UMA vez no SQL Editor de um projeto Supabase novo (ou vazio).
-- Não coloque a service role no site. Ela fica só na Vercel.

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text not null default '',
  price_cents integer not null check (price_cents >= 100),
  category_id bigint references public.categories (id) on delete set null,
  option_order text[] not null default '{}',
  option_values jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  weight_kg numeric(8,3) check (weight_kg is null or (weight_kg > 0 and weight_kg <= 30)),
  height_cm numeric(6,1) check (height_cm is null or (height_cm > 0 and height_cm <= 200)),
  width_cm numeric(6,1) check (width_cm is null or (width_cm > 0 and width_cm <= 200)),
  length_cm numeric(6,1) check (length_cm is null or (length_cm > 0 and length_cm <= 200)),
  color_swatches jsonb not null default '{}'::jsonb,
  composition text not null default '',
  care text not null default '',
  measurements text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  attributes jsonb not null default '{}'::jsonb,
  stock integer not null default 0 check (stock >= 0),
  price_cents integer check (price_cents is null or price_cents >= 100),
  active boolean not null default true
);

create unique index if not exists product_variants_combo_idx
  on public.product_variants (product_id, (attributes::text));

create index if not exists product_variants_product_id_idx
  on public.product_variants (product_id);

create table if not exists public.product_images (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  url text not null,
  alt text not null default '',
  color text,
  position integer not null default 0
);

create index if not exists product_images_product_id_idx
  on public.product_images (product_id);

create index if not exists products_category_id_idx
  on public.products (category_id);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  code text not null unique,
  status text not null default 'pendente'
    check (status in ('pendente', 'pago', 'cancelado', 'estornado', 'enviado')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  address jsonb not null,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  freight_cents integer not null default 0 check (freight_cents >= 0),
  freight_service text not null default '',
  freight_carrier text not null default '',
  freight_days integer check (freight_days is null or freight_days >= 0),
  freight_service_id integer check (freight_service_id is null or freight_service_id > 0),
  freight_packages jsonb not null default '[]'::jsonb,
  melhor_envio_cart_id text,
  melhor_envio_cart_ids jsonb not null default '[]'::jsonb,
  shipping_status text not null default '',
  total_cents integer not null check (total_cents >= 0),
  stock_applied boolean not null default false,
  attention text,
  infinitepay_url text,
  invoice_slug text,
  transaction_nsu text,
  capture_method text,
  receipt_url text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete restrict,
  variant_id bigint references public.product_variants (id) on delete restrict,
  name text not null,
  attributes jsonb not null default '{}'::jsonb,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0)
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_variant_id_idx on public.order_items (variant_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);

create table if not exists public.store_settings (
  key text primary key,
  value text not null default ''
);

-- Acesso só pelo servidor (service_role). Sem política para anon/authenticated.
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.store_settings enable row level security;

alter table public.categories force row level security;
alter table public.products force row level security;
alter table public.product_variants force row level security;
alter table public.product_images force row level security;
alter table public.orders force row level security;
alter table public.order_items force row level security;
alter table public.store_settings force row level security;

grant select, insert, update, delete on public.categories to service_role;
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.product_variants to service_role;
grant select, insert, update, delete on public.product_images to service_role;
grant select, insert, update, delete on public.orders to service_role;
grant select, insert, update, delete on public.order_items to service_role;
grant select, insert, update, delete on public.store_settings to service_role;

grant usage, select on sequence public.categories_id_seq to service_role;
grant usage, select on sequence public.products_id_seq to service_role;
grant usage, select on sequence public.product_variants_id_seq to service_role;
grant usage, select on sequence public.product_images_id_seq to service_role;
grant usage, select on sequence public.orders_id_seq to service_role;
grant usage, select on sequence public.order_items_id_seq to service_role;

revoke all on public.categories from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.product_variants from anon, authenticated;
revoke all on public.product_images from anon, authenticated;
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;
revoke all on public.store_settings from anon, authenticated;

create table if not exists public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_subscribers force row level security;
grant select, insert, update, delete on public.newsletter_subscribers to service_role;
revoke all on public.newsletter_subscribers from anon, authenticated;


-- Cria o pedido e confere o estoque. A baixa só acontece em marcar_pago.
create or replace function public.criar_pedido(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_var public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_qty integer;
  v_price integer;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal integer := 0;
  v_freight integer := 0;
  v_order_id bigint;
  v_code text;
  v_name text;
  v_email text;
  v_phone text;
  v_address jsonb;
begin
  v_name := btrim(coalesce(payload #>> '{customer,name}', ''));
  v_email := btrim(coalesce(payload #>> '{customer,email}', ''));
  v_phone := btrim(coalesce(payload #>> '{customer,phone}', ''));
  v_address := payload -> 'address';
  v_freight := coalesce((payload ->> 'freight_cents')::integer, 0);

  if v_name = '' or v_email = '' or v_phone = '' or v_address is null then
    raise exception 'dados incompletos' using errcode = 'P0001';
  end if;
  if v_freight < 0 then
    raise exception 'frete invalido' using errcode = 'P0001';
  end if;
  if jsonb_typeof(payload -> 'items') is distinct from 'array' or jsonb_array_length(payload -> 'items') = 0 then
    raise exception 'sacola vazia' using errcode = 'P0001';
  end if;

  for v_item in select value from jsonb_array_elements(payload -> 'items')
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'quantidade invalida' using errcode = 'P0001';
    end if;

    select * into v_var
    from public.product_variants
    where id = (v_item ->> 'variant_id')::bigint
    for update;

    if not found or not v_var.active then
      raise exception 'variacao indisponivel' using errcode = 'P0001';
    end if;

    select * into v_product from public.products where id = v_var.product_id;
    if not found or not v_product.active then
      raise exception 'produto indisponivel' using errcode = 'P0001';
    end if;
    if v_var.stock < v_qty then
      raise exception 'estoque insuficiente' using errcode = 'P0001';
    end if;

    v_price := coalesce(v_var.price_cents, v_product.price_cents);
    v_subtotal := v_subtotal + (v_price * v_qty);
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'variant_id', v_var.id,
      'product_id', v_product.id,
      'name', v_product.name,
      'attributes', v_var.attributes,
      'option_order', to_jsonb(v_product.option_order),
      'quantity', v_qty,
      'price', v_price
    ));
  end loop;

  v_code := 'LLB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.orders (
    code, status, customer_name, customer_email, customer_phone, address,
    subtotal_cents, freight_cents, total_cents, stock_applied
  ) values (
    v_code, 'pendente', v_name, v_email, v_phone, v_address,
    v_subtotal, v_freight, v_subtotal + v_freight, false
  ) returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, variant_id, name, attributes, quantity, unit_price_cents
  )
  select
    v_order_id,
    (line ->> 'product_id')::bigint,
    (line ->> 'variant_id')::bigint,
    line ->> 'name',
    line -> 'attributes',
    (line ->> 'quantity')::integer,
    (line ->> 'price')::integer
  from jsonb_array_elements(v_lines) as line;

  return jsonb_build_object(
    'order_id', v_order_id,
    'code', v_code,
    'subtotal_cents', v_subtotal,
    'freight_cents', v_freight,
    'total_cents', v_subtotal + v_freight,
    'items', v_lines
  );
end;
$$;

create or replace function public.marcar_pago(
  p_code text,
  p_slug text,
  p_txn text,
  p_method text,
  p_receipt text,
  p_amount integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_short boolean := false;
  v_attention text := null;
  r record;
begin
  select * into v_order from public.orders where code = p_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'status', 'inexistente');
  end if;

  if v_order.status in ('pago', 'enviado') then
    return jsonb_build_object('ok', true, 'status', v_order.status, 'updated', false, 'stock_applied', v_order.stock_applied);
  end if;
  if v_order.status = 'estornado' then
    return jsonb_build_object('ok', false, 'status', 'estornado');
  end if;

  if exists (
    select 1
    from public.order_items oi
    left join public.product_variants pv on pv.id = oi.variant_id
    where oi.order_id = v_order.id
      and (oi.variant_id is null or pv.id is null)
  ) then
    v_short := true;
  end if;

  if not v_short then
    for r in
      select oi.quantity, pv.stock
      from public.order_items oi
      join public.product_variants pv on pv.id = oi.variant_id
      where oi.order_id = v_order.id
      for update of pv
    loop
      if r.stock < r.quantity then
        v_short := true;
      end if;
    end loop;
  end if;

  if v_short then
    v_attention := 'Pagamento confirmado na InfinitePay, mas o estoque não cobre este pedido. Estorne no app da InfinitePay ou combine a entrega.';
  else
    update public.product_variants pv
    set stock = pv.stock - oi.quantity
    from public.order_items oi
    where oi.order_id = v_order.id
      and oi.variant_id = pv.id;
  end if;

  if p_amount is not null and p_amount <> v_order.total_cents then
    v_attention := concat_ws(' ', v_attention, 'O valor original informado pela InfinitePay difere do total do pedido.');
  end if;

  update public.orders set
    status = 'pago',
    paid_at = coalesce(paid_at, now()),
    invoice_slug = coalesce(nullif(p_slug, ''), invoice_slug),
    transaction_nsu = coalesce(nullif(p_txn, ''), transaction_nsu),
    capture_method = coalesce(nullif(p_method, ''), capture_method),
    receipt_url = coalesce(nullif(p_receipt, ''), receipt_url),
    stock_applied = not v_short,
    attention = nullif(btrim(coalesce(v_attention, '')), ''),
    updated_at = now()
  where id = v_order.id;

  return jsonb_build_object('ok', true, 'status', 'pago', 'updated', true, 'stock_applied', not v_short);
end;
$$;

create or replace function public.estornar_pedido(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where code = p_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'status', 'inexistente');
  end if;
  if v_order.status = 'estornado' then
    return jsonb_build_object('ok', true, 'status', 'estornado', 'updated', false);
  end if;
  if v_order.status not in ('pago', 'enviado') then
    return jsonb_build_object('ok', false, 'status', v_order.status);
  end if;

  if v_order.stock_applied then
    update public.product_variants pv
    set stock = pv.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = v_order.id
      and oi.variant_id = pv.id;
  end if;

  update public.orders
  set status = 'estornado', stock_applied = false, updated_at = now()
  where id = v_order.id;

  return jsonb_build_object('ok', true, 'status', 'estornado', 'updated', true);
end;
$$;

revoke all on function public.criar_pedido(jsonb) from public, anon, authenticated;
revoke all on function public.marcar_pago(text, text, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.estornar_pedido(text) from public, anon, authenticated;
grant execute on function public.criar_pedido(jsonb) to service_role;
grant execute on function public.marcar_pago(text, text, text, text, text, integer) to service_role;
grant execute on function public.estornar_pedido(text) to service_role;

insert into public.store_settings (key, value) values
  ('cnpj', ''),
  ('razao_social', ''),
  ('endereco', ''),
  ('email', ''),
  ('whatsapp', ''),
  ('prazo_envio', ''),
  ('frete_centavos', ''),
  ('mercado_livre_url', ''),
  ('instagram', 'https://www.instagram.com/lisalabelleofc'),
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

-- Produto real. Preço 3190 = R$ 31,90, o valor que o short já tinha no site.
do $$
declare
  v_cat bigint;
  v_prod bigint;
begin
  insert into public.categories (name, slug)
  values ('Shorts', 'shorts')
  on conflict (slug) do update set name = excluded.name
  returning id into v_cat;

  insert into public.products (
    slug, name, description, price_cents, category_id, option_order, option_values, active
  ) values (
    'SM01',
    'Short Tactel Masculino Bermuda Praia Casual Academia Bolso',
    'Short masculino bermuda em tactel, com bolso, cós elástico e cordão. Modelo liso, para praia, academia e uso casual. Só é possível comprar as combinações de cor e tamanho que têm estoque.' || E'\n\n' || 'Cuidados: lavar à máquina com água fria, sem alvejante, e secar à sombra.',
    3190,
    v_cat,
    array['Cor', 'Tamanho'],
    '{"Cor":["Azul","Cinza","Preto","Verde"],"Tamanho":["40 P","42 M","46 G","48 GG"]}'::jsonb,
    true
  )
  on conflict (slug) do nothing
  returning id into v_prod;

  if v_prod is null then
    return;
  end if;

  -- SEED_VARIANTS
  insert into public.product_variants (product_id, attributes, stock)
  select v_prod, jsonb_build_object('Cor', cor, 'Tamanho', tam), estoque
  from (values
    ('Azul', '40 P', 1),
    ('Azul', '42 M', 2),
    ('Azul', '46 G', 4),
    ('Azul', '48 GG', 1),
    ('Cinza', '40 P', 1),
    ('Cinza', '42 M', 3),
    ('Cinza', '46 G', 3),
    ('Cinza', '48 GG', 3),
    ('Preto', '42 M', 3),
    ('Preto', '46 G', 3),
    ('Preto', '48 GG', 1),
    ('Verde', '40 P', 1),
    ('Verde', '42 M', 2),
    ('Verde', '46 G', 2)
  ) as t(cor, tam, estoque);
  -- END_SEED_VARIANTS

  insert into public.product_images (product_id, url, alt, color, position) values
    (v_prod, '/fotos/short/azul.webp', 'Short tactel masculino azul', 'Azul', 0),
    (v_prod, '/fotos/short/cinza.png', 'Short tactel masculino cinza', 'Cinza', 0),
    (v_prod, '/fotos/short/preto.webp', 'Short tactel masculino preto', 'Preto', 0),
    (v_prod, '/fotos/short/preto-2.webp', 'Short tactel masculino preto, outro ângulo', 'Preto', 1),
    (v_prod, '/fotos/short/preto-3.webp', 'Short tactel masculino preto, detalhe', 'Preto', 2),
    (v_prod, '/fotos/short/verde-2.webp', 'Short tactel masculino verde', 'Verde', 0),
    (v_prod, '/fotos/short/verde-3.webp', 'Short tactel masculino verde, outro ângulo', 'Verde', 1),
    (v_prod, '/fotos/short/verde.webp', 'Short tactel masculino verde, foto alternativa', 'Verde', 2);

  update public.products set
    composition = 'Tactel',
    care = 'Lavar à máquina com água fria, sem alvejante, e secar à sombra.',
    color_swatches = '{"Azul":"#2750B8","Cinza":"#6E7278","Preto":"#222222","Verde":"#2A8F4A"}'::jsonb
  where id = v_prod;
end;
$$;

-- MAPA
-- camisola-curta-rosa-p P Rosa pink 7990 0
-- camisola-curta-verde-agua-p P Verde-água 7990 0
-- camisola-curta-preta-m M Preta 7990 0
-- camisola-curta-vermelha-m M Vermelha 7990 0
-- camisola-curta-vinho-m M Vinho 7990 0
-- camisola-longa-vermelha-m M Vermelha 7990 0
-- camisola-curta-vermelha-g G Vermelha 7990 0
-- camisola-longa-verde-agua-g G Verde-água 7990 0
-- camisola-curta-preta-g G Preta 7990 0
-- camisola-longa-roxa-g G Roxa 7990 0
-- camisola-longa-salmao-gg GG Salmão 7990 0
-- camisola-curta-rosa-gg GG Rosa 7990 0
-- camisola-curta-rose-gg GG Rosê 7990 0
-- camisola-curta-azul-gg GG Azul clara 7990 0
-- END_MAPA

-- SEED_CAMISOLAS
do $$
declare
  r record;
  v_cat bigint;
  v_prod bigint;
  v_foto text;
  v_i integer;
begin
  insert into public.categories (name, slug)
  values ('Camisolas', 'camisolas')
  on conflict (slug) do update set name = excluded.name
  returning id into v_cat;

  for r in
    select * from (values
      ('camisola-curta-rosa-p', 'Camisola curta rosa pink P', 'P', 'Rosa pink', '#E67B9A', 7990, 0, 'Conjunto de blusinha e shortinho em rosa pink, leve e com brilho discreto. A blusa tem alças finas, decote em V e renda na frente; o shortinho acompanha no mesmo tom, com cós elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda frontal e shortinho combinando
Tamanho disponível: P.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-rosa-p-1.webp', '/fotos/camisolas/curta-rosa-p-2.webp']::text[]),
      ('camisola-curta-verde-agua-p', 'Camisola curta verde-água P', 'P', 'Verde-água', '#A9C9C0', 7990, 0, 'Conjunto de blusinha e shortinho em verde-água, de caimento solto e toque liso. A renda contorna o decote e as alças são finas; o shortinho fecha em elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no decote e shortinho combinando
Tamanho disponível: P.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-verde-agua-p-1.webp', '/fotos/camisolas/curta-verde-agua-p-2.webp']::text[]),
      ('camisola-curta-preta-m', 'Camisola curta preta M', 'M', 'Preta', '#1A1614', 7990, 0, 'Conjunto preto de blusinha e shortinho, com brilho baixo e renda em faixa na frente. As alças são finas e o shortinho tem cós elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda frontal e shortinho combinando
Tamanho disponível: M.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-preta-m-1.webp', '/fotos/camisolas/curta-preta-m-2.webp']::text[]),
      ('camisola-curta-vermelha-m', 'Camisola curta vermelha M', 'M', 'Vermelha', '#B01E28', 7990, 0, 'Conjunto vermelho de blusinha e shortinho, com toque liso e renda sobre o busto. As alças são finas e o shortinho acompanha o tom da blusa.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no busto e shortinho combinando
Tamanho disponível: M.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-vermelha-m-1.webp', '/fotos/camisolas/curta-vermelha-m-2.webp']::text[]),
      ('camisola-curta-vinho-m', 'Camisola curta vinho M', 'M', 'Vinho', '#6E2430', 7990, 0, 'Conjunto vinho de blusinha e shortinho, escuro e com brilho contido. A renda fica no decote e no centro da blusa; o shortinho tem cós elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no decote e shortinho combinando
Tamanho disponível: M.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-vinho-m-1.webp', '/fotos/camisolas/curta-vinho-m-2.webp']::text[]),
      ('camisola-longa-vermelha-m', 'Camisola longa vermelha M', 'M', 'Vermelha', '#C41E2A', 7990, 0, 'Camisola vestido vermelha, mais longa que o conjunto de shortinho, com barra solta e toque acetinado. O decote em V leva renda e um laço pequeno; as alças são finas.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no decote e modelagem de vestido curto
Tamanho disponível: M.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/longa-vermelha-m-1.webp', '/fotos/camisolas/longa-vermelha-m-2.webp']::text[]),
      ('camisola-curta-vermelha-g', 'Camisola curta vermelha G', 'G', 'Vermelha', '#B01018', 7990, 0, 'Conjunto vermelho de blusinha e shortinho, com renda descendo pelo centro da blusa. As alças são finas e o shortinho tem cós elástico e barra curva.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda central e shortinho combinando
Tamanho disponível: G.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-vermelha-g-1.webp']::text[]),
      ('camisola-longa-verde-agua-g', 'Camisola longa verde-água G', 'G', 'Verde-água', '#8DB5A6', 7990, 0, 'Camisola vestido em verde-água, com caimento solto e aparência mais fosca que as peças de brilho. A renda cobre o busto e desce pelas laterais, em alças finas.

Tecido: Toque macio de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no busto e nas laterais, modelagem de vestido
Tamanho disponível: G.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque macio de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/longa-verde-agua-g-1.webp']::text[]),
      ('camisola-curta-preta-g', 'Camisola curta preta G', 'G', 'Preta', '#161616', 7990, 0, 'Conjunto preto de blusinha e shortinho, com brilho de cetim e uma faixa de renda no centro. As alças são finas e o shortinho tem cós elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda central e shortinho combinando
Tamanho disponível: G.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-preta-g-1.webp']::text[]),
      ('camisola-longa-roxa-g', 'Camisola longa roxa G', 'G', 'Roxa', '#AF2C9A', 7990, 0, 'Camisola vestido roxa, com brilho liso e uma faixa de renda do busto até a barra. As alças são finas e o decote é em V.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no busto e no centro, modelagem de vestido
Tamanho disponível: G.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/longa-roxa-g-1.webp']::text[]),
      ('camisola-longa-salmao-gg', 'Camisola longa salmão GG', 'GG', 'Salmão', '#E09080', 7990, 0, 'Camisola vestido em salmão, com toque acetinado e renda em V sobre o busto. As alças são finas e a barra é solta, arredondada.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no decote e modelagem de vestido
Tamanho disponível: GG.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/longa-salmao-gg-1.webp']::text[]),
      ('camisola-curta-rosa-gg', 'Camisola curta rosa GG', 'GG', 'Rosa', '#C45A78', 7990, 0, 'Conjunto rosa de blusinha e shortinho, com brilho liso e renda em V no busto. As alças são finas e o shortinho tem cós elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no busto e shortinho combinando
Tamanho disponível: GG.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-rosa-gg-1.webp']::text[]),
      ('camisola-curta-rose-gg', 'Camisola curta rosê GG', 'GG', 'Rosê', '#E4B8AA', 7990, 0, 'Conjunto rosê claro de blusinha e shortinho, com toque acetinado e renda cobrindo o busto. As alças são finas e o shortinho acompanha o tom.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda ampla no busto e shortinho combinando
Tamanho disponível: GG.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-rose-gg-1.webp']::text[]),
      ('camisola-curta-azul-gg', 'Camisola curta azul clara GG', 'GG', 'Azul clara', '#7EADD0', 7990, 0, 'Conjunto azul claro de blusinha e shortinho, com brilho liso e renda geométrica no busto. As alças são finas e o shortinho tem cós elástico.

Tecido: Toque acetinado de microfibra com renda. A composição exata está na etiqueta.
Detalhes: alças finas, renda no busto e shortinho combinando
Tamanho disponível: GG.
Cuidados: lavar à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra e não passar a renda.', 'Toque acetinado de microfibra com renda. A composição exata está na etiqueta.', 'Lavagem sugerida para este tipo de peça: à mão ou no ciclo delicado, com água fria, sem alvejante. Secar à sombra, sem secadora. Não passar a renda.', array['/fotos/camisolas/curta-azul-gg-1.webp']::text[])
    ) as t(slug, nome, tamanho, cor, hex, preco, estoque, descricao, composicao, cuidados, fotos)
  loop
    insert into public.products (
      slug, name, description, price_cents, category_id, option_order, option_values,
      active, composition, care, color_swatches, measurements
    ) values (
      r.slug, r.nome, r.descricao, r.preco, v_cat, array['Cor', 'Tamanho'],
      jsonb_build_object('Cor', jsonb_build_array(r.cor), 'Tamanho', jsonb_build_array(r.tamanho)),
      true, r.composicao, r.cuidados, jsonb_build_object(r.cor, r.hex), ''
    )
    on conflict (slug) do update set
      name = excluded.name,
      description = excluded.description,
      price_cents = excluded.price_cents,
      category_id = excluded.category_id,
      option_order = excluded.option_order,
      option_values = excluded.option_values,
      composition = excluded.composition,
      care = excluded.care,
      color_swatches = excluded.color_swatches,
      active = true
    returning id into v_prod;

    if not exists (select 1 from public.product_variants where product_id = v_prod) then
      insert into public.product_variants (product_id, attributes, stock, active)
      values (v_prod, jsonb_build_object('Cor', r.cor, 'Tamanho', r.tamanho), r.estoque, true);
    end if;

    if not exists (select 1 from public.product_images where product_id = v_prod) then
      v_i := 0;
      foreach v_foto in array r.fotos loop
        insert into public.product_images (product_id, url, alt, color, position)
        values (v_prod, v_foto, r.nome, r.cor, v_i);
        v_i := v_i + 1;
      end loop;
    end if;
  end loop;
end;
$$;
-- END_SEED_CAMISOLAS

do $$
begin
  insert into storage.buckets (id, name, public)
  values ('produtos', 'produtos', true)
  on conflict (id) do nothing;

  drop policy if exists "fotos publicas da loja" on storage.objects;
  create policy "fotos publicas da loja"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'produtos');
exception when others then
  raise notice 'Confira no Storage se o bucket publico produtos existe: %', sqlerrm;
end $$;
