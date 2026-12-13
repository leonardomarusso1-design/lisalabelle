import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Seo from '../components/Seo';
import ShippingQuote from '../components/ShippingQuote';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { aplicarCep } from '../lib/cep';
import { moneyFromCents } from '../lib/format';

const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];

const campo = 'w-full rounded border border-sand bg-white px-3 py-3 text-base outline-none focus:border-cta';

export default function Checkout() {
  const { items, clear } = useCart();
  const store = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', cep: '', street: '', number: '',
    complement: '', neighborhood: '', city: '', state: '',
  });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [freteId, setFreteId] = useState('');
  const [cotacao, setCotacao] = useState({ status: 'idle', opcoes: [], aviso: '', erro: '' });
  const cepPedido = useRef('');

  const produtos = items.reduce((sum, item) => sum + item.qty * (item.precoCentavos || Math.round(item.preco * 100)), 0);
  const escolhido = cotacao.opcoes.find((opcao) => opcao.id === freteId);
  const total = produtos + (escolhido ? escolhido.precoCentavos : 0);
  const itensFrete = items.map((item) => ({ variantId: item.variantId, quantity: item.qty }));

  const set = (key) => (event) => setForm((atual) => ({ ...atual, [key]: event.target.value }));

  const buscarCep = async (valor) => {
    const cep = String(valor || '').replace(/\D/g, '');
    if (cep.length !== 8 || cepPedido.current === cep) return;
    cepPedido.current = cep;
    try {
      const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(4000)
        : undefined;
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal });
      if (!res.ok) {
        if (cepPedido.current === cep) cepPedido.current = '';
        return;
      }
      const data = await res.json();
      if (cepPedido.current !== cep) return;
      setForm((atual) => {
        if (atual.cep.replace(/\D/g, '') !== cep) return atual;
        return aplicarCep(atual, data);
      });
      if (!data || data.erro) cepPedido.current = '';
    } catch {
      if (cepPedido.current === cep) cepPedido.current = '';
      /* o cliente completa o endereço na mão */
    }
  };

  const aoDigitarCep = (event) => {
    const value = event.target.value;
    setForm((atual) => ({ ...atual, cep: value }));
    buscarCep(value);
  };

  const pagar = async (event) => {
    event.preventDefault();
    setErro('');
    if (!items.length) {
      setErro('Sua sacola está vazia.');
      return;
    }
    if (!store.pagamentoConfigurado) {
      setErro('O pagamento ainda não foi ligado. A loja precisa configurar a InfinitePay.');
      return;
    }
    if (!escolhido) {
      setErro(cotacao.erro || 'Escolha uma opção de frete para continuar.');
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name: form.name, email: form.email, phone: form.phone },
          address: form,
          items: items.map((item) => ({ variantId: item.variantId, quantity: item.qty })),
          frete: { servicoId: freteId },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setErro(data.erro || 'Não foi possível abrir o pagamento.');
        setEnviando(false);
        return;
      }
      sessionStorage.setItem('llb_pedido', data.code);
      clear();
      window.location.assign(data.url);
    } catch {
      setErro('Não foi possível abrir o pagamento.');
      setEnviando(false);
    }
  };

  if (!items.length) {
    return (
      <div className="container-x py-16 text-center">
        <Seo title="Finalizar compra" description="A sacola está vazia." />
        <h1 className="font-serif text-3xl">Sua sacola está vazia</h1>
        <Link to="/produtos" className="btn-cta mt-6">Ver peças</Link>
      </div>
    );
  }

  return (
    <>
      <Seo title="Finalizar compra" description="Informe a entrega, escolha o frete pelo CEP e pague com segurança pela InfinitePay. Compra sem cadastro." />
      <div className="container-x py-8 md:py-12">
        <button type="button" onClick={() => navigate(-1)} className="text-sm font-semibold text-cta">Voltar</button>
        <h1 className="mt-3 font-serif text-3xl">Finalizar compra</h1>
        <form onSubmit={pagar} className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
          <div className="grid gap-4">
            <label className="grid gap-1 text-sm font-semibold">Nome completo
              <input required autoComplete="name" value={form.name} onChange={set('name')} className={campo} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">E-mail
              <input required type="email" autoComplete="email" value={form.email} onChange={set('email')} className={campo} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Celular com DDD
              <input required autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} className={campo} placeholder="DDD e número" />
            </label>
            <label className="grid gap-1 text-sm font-semibold">CEP
              <input required inputMode="numeric" autoComplete="postal-code" value={form.cep} onChange={aoDigitarCep} onBlur={(event) => buscarCep(event.target.value)} className={campo} placeholder="00000-000" />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Rua
              <input required autoComplete="address-line1" value={form.street} onChange={set('street')} className={campo} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold">Número
                <input required value={form.number} onChange={set('number')} className={campo} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Complemento
                <input value={form.complement} onChange={set('complement')} className={campo} />
              </label>
            </div>
            <label className="grid gap-1 text-sm font-semibold">Bairro
              <input required value={form.neighborhood} onChange={set('neighborhood')} className={campo} />
            </label>
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <label className="grid gap-1 text-sm font-semibold">Cidade
                <input required value={form.city} onChange={set('city')} className={campo} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">UF
                <select required value={form.state} onChange={set('state')} className={campo}>
                  <option value="">UF</option>
                  {UFS.map((uf) => <option key={uf}>{uf}</option>)}
                </select>
              </label>
            </div>
          </div>

          <aside className="h-fit border border-sand bg-white p-5">
            <h2 className="font-serif text-2xl">Pedido</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {items.map((item) => (
                <li key={item.key} className="flex justify-between gap-3">
                  <span>{item.qty}× {item.nome}{item.detalhe ? ` (${item.detalhe})` : ''}</span>
                  <span className="shrink-0 font-semibold">{moneyFromCents(item.qty * (item.precoCentavos || Math.round(item.preco * 100)))}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-sand pt-4">
              <ShippingQuote
                items={itensFrete}
                cep={form.cep}
                escolha
                value={freteId}
                onChange={setFreteId}
                onQuote={setCotacao}
              />
            </div>
            <div className="mt-4 space-y-1 border-t border-sand pt-4 text-sm">
              <div className="flex justify-between"><span>Produtos</span><span>{moneyFromCents(produtos)}</span></div>
              <div className="flex justify-between">
                <span>Frete</span>
                <span>{escolhido ? (escolhido.precoCentavos === 0 ? 'grátis' : moneyFromCents(escolhido.precoCentavos)) : 'escolha uma opção'}</span>
              </div>
              <div className="flex justify-between pt-2 text-lg font-bold"><span>Total</span><span>{moneyFromCents(escolhido ? total : produtos)}</span></div>
            </div>
            {erro && <p role="alert" className="mt-4 text-sm font-semibold text-cta">{erro}</p>}
            <button type="submit" className="btn-cta mt-4 min-h-14 w-full text-lg" disabled={enviando || !store.pagamentoConfigurado || !escolhido}>
              {enviando ? 'Abrindo pagamento…' : 'Pagar com InfinitePay'}
            </button>
            {!store.pagamentoConfigurado && (
              <p className="mt-3 text-muted">O botão liga quando a InfiniteTag e o endereço do site estiverem na Vercel.</p>
            )}
            <p className="mt-3 text-muted">Compra sem cadastro. Você segue para o ambiente da InfinitePay. A loja não vê nem guarda o cartão.</p>
          </aside>
        </form>
      </div>
    </>
  );
}
