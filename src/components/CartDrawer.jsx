import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CloseIcon, MinusIcon, PlusIcon, BagIcon, CheckIcon, PixIcon, LockIcon } from './Icons';
import ProductImage from './ProductImage';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { money } from '../lib/format';
import { WHATSAPP_NUMBER } from '../config';

const FRETE_GRATIS_VALOR = 199;

export default function CartDrawer() {
  const { open, setOpen, items, subtotal, setQty, remove, count, clear } = useCart();
  const { bySku } = useProducts();
  const [step, setStep] = useState('cart'); // 'cart' | 'checkout' | 'success'

  // Cupom de desconto
  const [cupomInput, setCupomInput] = useState('');
  const [cupomAplicado, setCupomAplicado] = useState(null);
  const [cupomMsg, setCupomMsg] = useState('');

  // Formulário de checkout
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [pagamento, setPagamento] = useState('Pix'); // 'Pix' | 'Cartão'
  const [lastOrder, setLastOrder] = useState(null);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open) {
      setStep('cart');
      setCopiedPix(false);
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, setOpen]);

  // Cálculos financeiros
  const descontoCupom = cupomAplicado ? subtotal * cupomAplicado.taxa : 0;
  const descontoPix = pagamento === 'Pix' ? (subtotal - descontoCupom) * 0.05 : 0;
  const valorFrete = subtotal >= FRETE_GRATIS_VALOR ? 0 : 14.90;
  const totalFinal = Math.max(0, subtotal - descontoCupom - descontoPix + valorFrete);
  const faltaFreteGratis = Math.max(0, FRETE_GRATIS_VALOR - subtotal);

  const aplicarCupom = (e) => {
    e.preventDefault();
    const code = cupomInput.trim().toUpperCase();
    if (code === 'LISA10' || code === 'PRIMEIRACOMPRA' || code === 'BEMVINDA10') {
      setCupomAplicado({ codigo: code, taxa: 0.1 });
      setCupomMsg('Cupom de 10% OFF aplicado com sucesso!');
    } else {
      setCupomMsg('Cupom inválido. Tente LISA10');
    }
  };

  const handleCheckoutSubmit = (e) => {
    e.preventDefault();
    if (!nome.trim() || !telefone.trim()) {
      alert('Por favor, preencha seu nome e WhatsApp.');
      return;
    }

    const orderId = `PED-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder = {
      id: orderId,
      date: new Date().toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      customer: {
        name: nome,
        phone: telefone,
        address: endereco || 'A combinar',
        city: 'Brasil',
        cep: cep || '00000-000',
      },
      items: items.map((it) => ({
        nome: it.nome,
        sku: it.sku,
        cor: it.cor,
        tam: it.tam,
        qty: it.qty,
        preco: it.preco,
      })),
      payment: pagamento,
      total: totalFinal,
      status: 'Aguardando Pagamento',
    };

    // Salva no localStorage para o painel do lojista
    const currentOrders = JSON.parse(localStorage.getItem('lisalabelle_orders') || '[]');
    localStorage.setItem('lisalabelle_orders', JSON.stringify([newOrder, ...currentOrders]));
    setLastOrder(newOrder);

    // Formata mensagem para o WhatsApp do lojista
    const itensMsg = items
      .map((it) => `• ${it.qty}x ${it.nome} (${it.cor} · ${it.tam}) - ${money(it.preco * it.qty)}`)
      .join('\n');

    const textoWhatsApp = `🛍️ *NOVO PEDIDO - LISA LA BELLE* (${orderId})\n------------------------------\n👤 *Cliente:* ${nome}\n📱 *WhatsApp:* ${telefone}\n📍 *Entrega:* ${endereco || 'A combinar'} (CEP: ${cep || 'Não informado'})\n\n📦 *Itens do Pedido:*\n${itensMsg}\n\n💰 *Resumo:*\nSubtotal: ${money(subtotal)}${cupomAplicado ? `\nDesconto (${cupomAplicado.codigo}): -${money(descontoCupom)}` : ''}${pagamento === 'Pix' ? `\nDesconto Pix (5%): -${money(descontoPix)}` : ''}\nFrete: ${valorFrete === 0 ? 'Grátis' : money(valorFrete)}\n*TOTAL FINAL: ${money(totalFinal)}*\n💳 *Forma:* ${pagamento}\n------------------------------\nOlá! Gostaria de confirmar e finalizar este pedido.`;

    const targetWa = localStorage.getItem('llb_wa_number') || WHATSAPP_NUMBER || '5511999999999';
    const waUrl = `https://wa.me/${targetWa}?text=${encodeURIComponent(textoWhatsApp)}`;

    setStep('success');
    window.open(waUrl, '_blank');
  };

  const pixKey = localStorage.getItem('llb_pix_key') || 'financeiro@lisalabelle.com.br';

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-ink/50 backdrop-blur-xs transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Sacola"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ease-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* HEADER DO DRAWER */}
        <div className="flex items-center justify-between border-b border-sand px-4 py-4 md:px-6">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button onClick={() => setStep('cart')} className="text-xs font-semibold text-cta mr-1 hover:underline">
                ← Sacola
              </button>
            )}
            <h2 className="font-serif text-xl font-bold">
              {step === 'cart' && `Sua sacola (${count})`}
              {step === 'checkout' && 'Finalizar Pedido'}
              {step === 'success' && 'Pedido Registrado!'}
            </h2>
          </div>
          <button onClick={() => setOpen(false)} className="-mr-2 flex h-11 w-11 items-center justify-center text-ink/70 hover:text-cta" aria-label="Fechar sacola">
            <CloseIcon />
          </button>
        </div>

        {/* BARRA DE FRETE GRÁTIS */}
        {step === 'cart' && items.length > 0 && (
          <div className="bg-[#EFE9E3] px-4 py-2 text-center text-xs text-ink/80 border-b border-sand">
            {faltaFreteGratis === 0 ? (
              <span className="font-bold text-green-800">🎉 Parabéns! Você ganhou Frete Grátis!</span>
            ) : (
              <span>
                Faltam apenas <strong className="text-cta font-bold">{money(faltaFreteGratis)}</strong> para <strong>Frete Grátis</strong>!
              </span>
            )}
          </div>
        )}

        {/* PASSO 1: ITENS DA SACOLA */}
        {step === 'cart' && (
          <>
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <BagIcon width={48} height={48} className="text-cta" />
                <p className="text-lg font-serif">Sua sacola está vazia.</p>
                <p className="text-xs text-ink/70 max-w-xs">Explore nossas coleções e descubra peças versáteis que vestem perfeitamente.</p>
                <Link to="/produtos" onClick={() => setOpen(false)} className="btn-cta text-sm py-2.5 px-6">
                  Ver Coleção
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-sand overflow-y-auto px-4 md:px-6">
                  {items.map((it) => {
                    const p = bySku[it.sku];
                    return (
                      <li key={it.key} className="flex gap-3.5 py-4">
                        <Link to={it.kit ? '/kits' : `/produto/${it.sku}`} onClick={() => setOpen(false)} className="block h-24 w-20 shrink-0 overflow-hidden rounded bg-sand">
                          {it.imagem ? <img src={it.imagem} alt="" className="h-full w-full object-cover" /> : p && <ProductImage product={p} color={it.cor} />}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="font-semibold text-sm leading-snug line-clamp-2 text-ink">{it.nome}</p>
                          <p className="text-xs text-ink/70 mt-0.5">{it.detalhe || `${it.cor} · Tam ${it.tam}`}</p>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center border border-sand bg-white">
                              <button className="flex h-8 w-8 items-center justify-center text-ink/70 hover:text-cta" aria-label="Diminuir quantidade" onClick={() => (it.qty > 1 ? setQty(it.key, it.qty - 1) : remove(it.key))}>
                                <MinusIcon width={14} height={14} />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold" aria-live="polite">{it.qty}</span>
                              <button className="flex h-8 w-8 items-center justify-center text-ink/70 hover:text-cta disabled:opacity-40" aria-label="Aumentar quantidade" disabled={it.max != null && it.qty >= it.max} onClick={() => setQty(it.key, it.qty + 1)}>
                                <PlusIcon width={14} height={14} />
                              </button>
                            </div>
                            <p className="font-bold text-sm text-ink">{money(it.preco * it.qty)}</p>
                          </div>
                          <button onClick={() => remove(it.key)} className="mt-1 self-start text-[11px] text-ink/50 underline hover:text-cta">
                            Remover item
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* RESUMO E CUPOM */}
                <div className="border-t border-sand bg-cream px-4 py-4 md:px-6">
                  {/* Campo de Cupom */}
                  <form onSubmit={aplicarCupom} className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={cupomInput}
                      onChange={(e) => setCupomInput(e.target.value)}
                      placeholder="Cupom (ex: LISA10)"
                      className="flex-1 rounded border border-sand bg-white px-3 py-1.5 text-xs outline-none focus:border-cta"
                    />
                    <button type="submit" className="border border-ink bg-ink px-3 py-1.5 text-xs font-semibold text-cream hover:bg-cta hover:border-cta">
                      Aplicar
                    </button>
                  </form>
                  {cupomMsg && <p className={`text-xs mb-2 ${cupomAplicado ? 'text-green-800 font-bold' : 'text-cta'}`}>{cupomMsg}</p>}

                  <div className="space-y-1.5 text-xs text-ink/80 border-t border-sand/60 pt-2.5">
                    <div className="flex justify-between">
                      <span>Subtotal dos produtos</span>
                      <strong>{money(subtotal)}</strong>
                    </div>
                    {cupomAplicado && (
                      <div className="flex justify-between text-green-800 font-semibold">
                        <span>Desconto Cupom ({cupomAplicado.codigo})</span>
                        <span>-{money(descontoCupom)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Frete estimado</span>
                      <span className={valorFrete === 0 ? 'text-green-800 font-bold' : ''}>
                        {valorFrete === 0 ? 'Grátis' : money(valorFrete)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between border-t border-sand pt-3 text-base font-bold">
                    <span>Total Estimado</span>
                    <strong className="text-xl text-cta">{money(totalFinal)}</strong>
                  </div>

                  <button className="btn-cta mt-4 w-full text-sm py-3" onClick={() => setStep('checkout')}>
                    Avançar para Checkout →
                  </button>
                  <p className="mt-2 text-center text-[11px] text-ink/60">
                    🔒 Compra segura · Dados salvos com privacidade
                  </p>
                </div>
              </>
            )}
          </>
        )}

        {/* PASSO 2: FORMULÁRIO DE CHECKOUT */}
        {step === 'checkout' && (
          <form onSubmit={handleCheckoutSubmit} className="flex flex-1 flex-col overflow-y-auto px-4 py-4 md:px-6">
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase tracking-wider text-ink/75 mb-1">Seu Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Ana Paula da Silva"
                  className="w-full rounded border border-sand bg-white px-3 py-2 text-sm outline-none focus:border-cta"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-ink/75 mb-1">WhatsApp / Celular com DDD *</label>
                <input
                  type="tel"
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full rounded border border-sand bg-white px-3 py-2 text-sm outline-none focus:border-cta"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-ink/75 mb-1">CEP de Entrega</label>
                <input
                  type="text"
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  placeholder="00000-000"
                  maxLength={9}
                  className="w-full rounded border border-sand bg-white px-3 py-2 text-sm outline-none focus:border-cta"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-ink/75 mb-1">Endereço Completo (Rua, Nº, Bairro)</label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, Número, Complemento e Bairro"
                  className="w-full rounded border border-sand bg-white px-3 py-2 text-sm outline-none focus:border-cta"
                />
              </div>

              {/* FORMA DE PAGAMENTO */}
              <div className="border-t border-sand pt-4">
                <label className="block font-bold uppercase tracking-wider text-ink/75 mb-2">Forma de Pagamento</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPagamento('Pix')}
                    className={`flex flex-col items-center justify-center p-3 rounded border text-center transition ${
                      pagamento === 'Pix' ? 'border-cta bg-cta/10 text-cta font-bold' : 'border-sand bg-white text-ink/80'
                    }`}
                  >
                    <PixIcon width={22} height={22} className="text-cta mb-1" />
                    <span>Pix (5% OFF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPagamento('Cartão')}
                    className={`flex flex-col items-center justify-center p-3 rounded border text-center transition ${
                      pagamento === 'Cartão' ? 'border-cta bg-cta/10 text-cta font-bold' : 'border-sand bg-white text-ink/80'
                    }`}
                  >
                    <span className="text-lg mb-1">💳</span>
                    <span>Cartão de Crédito</span>
                  </button>
                </div>
              </div>
            </div>

            {/* RESUMO FINAL E CONFIRMAÇÃO */}
            <div className="mt-auto border-t border-sand bg-cream pt-4 pb-2">
              <div className="space-y-1 text-xs text-ink/80 mb-3">
                <div className="flex justify-between">
                  <span>Itens ({count})</span>
                  <span>{money(subtotal)}</span>
                </div>
                {pagamento === 'Pix' && (
                  <div className="flex justify-between text-green-800 font-semibold">
                    <span>Desconto 5% no Pix</span>
                    <span>-{money(descontoPix)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-ink pt-1 border-t border-sand/50">
                  <span>Total a Pagar</span>
                  <span className="text-cta text-lg">{money(totalFinal)}</span>
                </div>
              </div>

              <button type="submit" className="btn-cta w-full text-sm py-3 flex items-center justify-center gap-2">
                Concluir Pedido via WhatsApp 🚀
              </button>
              <p className="mt-2 text-center text-[11px] text-ink/60">
                Ao clicar, seu pedido será registrado e enviado para confirmação no WhatsApp da loja.
              </p>
            </div>
          </form>
        )}

        {/* PASSO 3: SUCESSO / CONFIRMAÇÃO */}
        {step === 'success' && lastOrder && (
          <div className="flex flex-1 flex-col p-6 text-center overflow-y-auto">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
              <CheckIcon width={32} height={32} />
            </span>
            <h3 className="mt-4 font-serif text-2xl font-bold text-ink">Pedido Registrado!</h3>
            <p className="mt-1 text-xs font-bold text-cta">Código: {lastOrder.id}</p>
            <p className="mt-2 text-xs text-ink/75 leading-relaxed">
              O resumo do seu pedido foi gerado e enviado para nosso canal de atendimento no WhatsApp.
            </p>

            {/* BOX DO PIX */}
            {lastOrder.payment === 'Pix' && (
              <div className="mt-5 rounded border border-sand bg-white p-4 text-left text-xs shadow-sm">
                <div className="flex items-center gap-1.5 font-bold text-ink mb-1">
                  <PixIcon width={18} height={18} className="text-cta" />
                  <span>Chave Pix Oficial da Loja</span>
                </div>
                <p className="text-[11px] text-ink/70">Copie a chave para efetuar o pagamento com seu banco:</p>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={pixKey}
                    className="flex-1 rounded border border-sand bg-sand/30 px-2.5 py-1.5 text-xs font-mono select-all"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(pixKey);
                      setCopiedPix(true);
                      setTimeout(() => setCopiedPix(false), 2000);
                    }}
                    className="border border-ink bg-ink px-3 py-1.5 font-semibold text-cream text-xs hover:bg-cta hover:border-cta"
                  >
                    {copiedPix ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-ink/60">
                  Total com 5% de desconto: <strong className="text-cta">{money(lastOrder.total)}</strong>
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={() => {
                  clear();
                  setOpen(false);
                }}
                className="btn-cta text-sm py-2.5"
              >
                Continuar Comprando
              </button>
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="text-xs text-ink/60 underline hover:text-cta mt-2"
              >
                Ver pedido no Painel do Lojista (/admin)
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
