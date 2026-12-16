-- Camisolas reais, R$ 79,90. Estoque 0 até o Leonardo informar a quantidade.
-- Cada peça tem um único tamanho. GG, G, M e P não se misturam no mesmo produto.
-- Medidas ficam vazias de propósito.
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

alter table public.products add column if not exists measurements text not null default '';

create table if not exists public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_subscribers force row level security;
grant select, insert, update, delete on public.newsletter_subscribers to service_role;
revoke all on public.newsletter_subscribers from anon, authenticated;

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
