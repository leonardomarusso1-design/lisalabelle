-- Kit com 3 shorts: o pedido pode ter várias linhas da MESMA variante
-- (kit com cor repetida, kit + avulso iguais). As funções originais de
-- marcar_pago/estornar_pedido faziam update ... from order_items, que baixa
-- ou devolve só UMA linha por variante. Esta migração agrega a quantidade
-- por variante (sum(quantity) group by variant_id) na conferência, na baixa
-- e na devolução de estoque.
--
-- NÃO aplicada automaticamente: rodar no SQL Editor do Supabase.
-- É idempotente (create or replace) e não altera dados existentes.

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
    -- Quantidade AGREGADA por variante (kit pode repetir a mesma variante).
    for r in
      select sum(oi.quantity) as quantity, pv.stock
      from public.order_items oi
      join public.product_variants pv on pv.id = oi.variant_id
      where oi.order_id = v_order.id
      group by pv.id, pv.stock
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
    set stock = pv.stock - agg.quantity
    from (
      select variant_id, sum(quantity) as quantity
      from public.order_items
      where order_id = v_order.id and variant_id is not null
      group by variant_id
    ) agg
    where agg.variant_id = pv.id;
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
    set stock = pv.stock + agg.quantity
    from (
      select variant_id, sum(quantity) as quantity
      from public.order_items
      where order_id = v_order.id and variant_id is not null
      group by variant_id
    ) agg
    where agg.variant_id = pv.id;
  end if;

  update public.orders
  set status = 'estornado', stock_applied = false, updated_at = now()
  where id = v_order.id;

  return jsonb_build_object('ok', true, 'status', 'estornado', 'updated', true);
end;
$$;

revoke all on function public.marcar_pago(text, text, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.estornar_pedido(text) from public, anon, authenticated;
grant execute on function public.marcar_pago(text, text, text, text, text, integer) to service_role;
grant execute on function public.estornar_pedido(text) to service_role;
