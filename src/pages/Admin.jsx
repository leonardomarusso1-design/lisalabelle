import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { useProducts } from '../context/ProductsContext';
import { money, getStock } from '../lib/format';
import { colorHex } from '../lib/colors';
import { WHATSAPP_NUMBER, STORE_NAME } from '../config';
import { LockIcon, BagIcon, CheckIcon, RefreshIcon, UserIcon } from '../components/Icons';

export default function Admin() {
  const { products, bySku } = useProducts();
  const [tab, setTab] = useState('orders'); // 'orders' | 'inventory' | 'config' | 'guide'
  const [orders, setOrders] = useState([]);
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'low' | 'out'
  const [selectedSku, setSelectedSku] = useState(null);

  // Configurações locais editáveis
  const [pixKey, setPixKey] = useState(() => localStorage.getItem('llb_pix_key') || 'financeiro@lisalabelle.com.br');
  const [waNumber, setWaNumber] = useState(() => localStorage.getItem('llb_wa_number') || WHATSAPP_NUMBER || '5511999999999');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(() => localStorage.getItem('llb_free_ship') || '199');
  const [configSaved, setConfigSaved] = useState(false);

  // Carregar pedidos salvos do localStorage
  useEffect(() => {
    const saved = localStorage.getItem('lisalabelle_orders');
    if (saved) {
      try {
        setOrders(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    } else {
      // Pedidos demonstrativos de exemplo inicial caso ainda não haja pedidos reais
      const demoOrders = [
        {
          id: 'PED-1042',
          date: new Date(Date.now() - 3600000 * 4).toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          customer: { name: 'Mariana Vasconcelos', phone: '11987654321', city: 'São Paulo - SP', cep: '01310-100', address: 'Av. Paulista, 1000, Apto 42' },
          items: [
            { nome: 'Conjunto Top Cropped e Calça Social', sku: 'CJ03', cor: 'Marrom', tam: 'M', qty: 1, preco: 70.0 },
            { nome: 'Vestido Longo Casual', sku: 'VE01', cor: 'Preto', tam: 'M', qty: 1, preco: 49.9 },
          ],
          payment: 'Pix',
          total: 119.9,
          status: 'Pago',
        },
        {
          id: 'PED-1041',
          date: new Date(Date.now() - 3600000 * 24).toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          customer: { name: 'Rodrigo Mendonça', phone: '21998765432', city: 'Rio de Janeiro - RJ', cep: '22041-001', address: 'Rua Barata Ribeiro, 500' },
          items: [
            { nome: 'Kit com 3 Shorts Masculinos com Bolso', sku: 'SM01', cor: 'Kit', tam: 'Kit (Verde M · Preto G · Cinza M)', qty: 1, preco: 67.9 },
            { nome: 'Camiseta Masculina Manga Comprida', sku: 'CM08', cor: 'Azul Marinho', tam: 'G', qty: 1, preco: 54.9 },
          ],
          payment: 'Cartão de Crédito',
          total: 122.8,
          status: 'Enviado',
          tracking: 'BR9876543210',
        },
      ];
      setOrders(demoOrders);
      localStorage.setItem('lisalabelle_orders', JSON.stringify(demoOrders));
    }
  }, []);

  const updateOrderStatus = (orderId, newStatus) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o));
    setOrders(updated);
    localStorage.setItem('lisalabelle_orders', JSON.stringify(updated));
  };

  const handleSaveConfig = (e) => {
    e.preventDefault();
    localStorage.setItem('llb_pix_key', pixKey);
    localStorage.setItem('llb_wa_number', waNumber);
    localStorage.setItem('llb_free_ship', freeShippingThreshold);
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2000);
  };

  // Estatísticas do inventário e vendas
  let totalPecasEstoque = 0;
  let valorTotalEstoque = 0;
  const estoqueBaixoList = [];

  products.forEach((p) => {
    p.cores.forEach((c) => {
      p.tamanhos.forEach((t) => {
        const qty = getStock(p, c, t);
        if (Number.isFinite(qty)) {
          totalPecasEstoque += qty;
          valorTotalEstoque += qty * p.preco;
          if (qty > 0 && qty <= 5) {
            estoqueBaixoList.push({ sku: p.sku, nome: p.nome, cor: c, tam: t, qty });
          } else if (qty === 0) {
            // esgotado
          }
        }
      });
    });
  });

  const totalFaturado = orders
    .filter((o) => o.status !== 'Cancelado')
    .reduce((acc, o) => acc + (o.total || 0), 0);

  return (
    <>
      <Seo title="Painel do Lojista | Lisa La Belle" description="Área interna de gestão para administração de pedidos, inventário de peças e configurações da loja." />
      <div className="bg-[#F4EFEB] border-b border-sand/80 py-6">
        <div className="container-x flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-cta px-2 py-0.5 text-xs font-bold text-cream uppercase tracking-wide">Área Restrita</span>
              <h1 className="font-serif text-2xl md:text-3xl font-bold text-ink">Painel do Lojista — Lisa La Belle</h1>
            </div>
            <p className="mt-1 text-sm text-ink/70">Visão interna de controle: o que só você, dono da loja, tem acesso.</p>
          </div>
          <Link to="/" className="btn-ghost text-sm py-2 px-4 bg-white/70">
            ← Voltar para a Loja
          </Link>
        </div>
      </div>

      <div className="container-x py-8">
        {/* CARDS DE RESUMO OPERACIONAL */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="rounded border border-sand bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink/60">Faturamento Registrado</span>
            <p className="mt-2 text-2xl font-bold font-serif text-cta">{money(totalFaturado)}</p>
            <span className="mt-1 block text-xs text-ink/70">{orders.length} pedidos no total</span>
          </div>

          <div className="rounded border border-sand bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink/60">Estoque Físico Total</span>
            <p className="mt-2 text-2xl font-bold font-serif text-ink">{totalPecasEstoque} peças</p>
            <span className="mt-1 block text-xs text-ink/70">Valor de venda: {money(valorTotalEstoque)}</span>
          </div>

          <div className="rounded border border-sand bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink/60">Modelos Cadastrados</span>
            <p className="mt-2 text-2xl font-bold font-serif text-ink">{products.length} SKUs</p>
            <span className="mt-1 block text-xs text-ink/70">Feminino e Masculino (P a GG)</span>
          </div>

          <div className="rounded border border-sand bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink/60">Alertas de Estoque</span>
            <p className="mt-2 text-2xl font-bold font-serif text-[#C97B63]">{estoqueBaixoList.length} itens baixos</p>
            <span className="mt-1 block text-xs text-ink/70">Peças com 5 ou menos unidades</span>
          </div>
        </div>

        {/* NAVEGAÇÃO ENTRE ABAS DO PAINEL */}
        <div className="flex flex-wrap gap-2 border-b border-sand pb-3 mb-6">
          <button
            onClick={() => setTab('orders')}
            className={`rounded px-5 py-2.5 font-semibold text-sm transition ${
              tab === 'orders' ? 'bg-ink text-cream shadow-sm' : 'bg-white/80 text-ink/80 hover:bg-sand'
            }`}
          >
            📦 Gestão de Pedidos ({orders.length})
          </button>
          <button
            onClick={() => setTab('inventory')}
            className={`rounded px-5 py-2.5 font-semibold text-sm transition ${
              tab === 'inventory' ? 'bg-ink text-cream shadow-sm' : 'bg-white/80 text-ink/80 hover:bg-sand'
            }`}
          >
            📋 Inventário & Estoque Real
          </button>
          <button
            onClick={() => setTab('config')}
            className={`rounded px-5 py-2.5 font-semibold text-sm transition ${
              tab === 'config' ? 'bg-ink text-cream shadow-sm' : 'bg-white/80 text-ink/80 hover:bg-sand'
            }`}
          >
            ⚙️ Configurações da Loja
          </button>
          <button
            onClick={() => setTab('guide')}
            className={`rounded px-5 py-2.5 font-semibold text-sm transition ${
              tab === 'guide' ? 'bg-ink text-cream shadow-sm' : 'bg-white/80 text-ink/80 hover:bg-sand'
            }`}
          >
            🚀 Guia do Lojista: O Que Ter no E-commerce
          </button>
        </div>

        {/* ABA 1: GESTÃO DE PEDIDOS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Pedidos Recebidos</h2>
              <button
                onClick={() => {
                  const demoOrder = {
                    id: `PED-${Math.floor(1000 + Math.random() * 9000)}`,
                    date: new Date().toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                    customer: { name: 'Cliente Teste WhatsApp', phone: '11988887777', city: 'Campinas - SP', cep: '13010-000', address: 'Rua das Flores, 120' },
                    items: [{ nome: 'Camiseta Masculina Manga Curta', sku: 'CM01', cor: 'Branca', tam: 'M', qty: 2, preco: 39.9 }],
                    payment: 'Pix',
                    total: 79.8,
                    status: 'Aguardando Pagamento',
                  };
                  const updated = [demoOrder, ...orders];
                  setOrders(updated);
                  localStorage.setItem('lisalabelle_orders', JSON.stringify(updated));
                }}
                className="btn-ghost text-xs py-1.5 px-3"
              >
                + Simular Novo Pedido
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="rounded border border-sand bg-white p-12 text-center">
                <BagIcon width={36} height={36} className="mx-auto text-ink/40" />
                <p className="mt-3 text-lg font-semibold">Nenhum pedido recebido ainda.</p>
                <p className="text-sm text-ink/70">Quando os clientes finalizarem compras na sacola, os pedidos aparecerão aqui automaticamente.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div key={ord.id} className="rounded border border-sand bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/60 pb-3">
                      <div>
                        <span className="font-bold text-lg text-ink">{ord.id}</span>
                        <span className="ml-3 text-xs text-ink/60">📅 {ord.date}</span>
                        <span className="ml-3 text-xs font-semibold text-cta">💳 {ord.payment}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-ink/70">Status:</span>
                        <select
                          value={ord.status}
                          onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                          className="rounded border border-sand bg-sand/30 px-3 py-1 text-xs font-bold text-ink outline-none"
                        >
                          <option value="Aguardando Pagamento">Aguardando Pagamento</option>
                          <option value="Pago">Pago</option>
                          <option value="Em Separação">Em Separação</option>
                          <option value="Enviado">Enviado</option>
                          <option value="Concluído">Concluído</option>
                          <option value="Cancelado">Cancelado</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 py-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">Dados do Cliente</p>
                        <p className="mt-1 font-bold text-sm text-ink">{ord.customer.name}</p>
                        <p className="text-xs text-ink/80">📱 WhatsApp: {ord.customer.phone}</p>
                        <p className="text-xs text-ink/80">📍 {ord.customer.address}</p>
                        <p className="text-xs text-ink/70">{ord.customer.city} · CEP: {ord.customer.cep}</p>
                        <a
                          href={`https://wa.me/55${ord.customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${ord.customer.name}! Aqui é da Lisa La Belle referente ao seu pedido ${ord.id}.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#25D366] hover:underline"
                        >
                          💬 Chamar cliente no WhatsApp
                        </a>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">Itens Comprados</p>
                        <ul className="mt-1 space-y-1 text-xs">
                          {ord.items.map((it, idx) => (
                            <li key={idx} className="flex justify-between border-b border-sand/40 pb-1">
                              <span>
                                {it.qty}x {it.nome} ({it.cor} · {it.tam})
                              </span>
                              <strong>{money(it.preco * it.qty)}</strong>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 flex justify-between border-t border-sand pt-2 text-sm">
                          <span className="font-bold">Total do Pedido:</span>
                          <strong className="text-cta text-base">{money(ord.total)}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 2: INVENTÁRIO & ESTOQUE REAL */}
        {tab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Inventário Físico da Confecção</h2>
                <p className="text-xs text-ink/70">Base de dados real importada do inventário oficial da fábrica (P, M, G, GG).</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setStockFilter('all')}
                  className={`rounded px-3 py-1.5 text-xs font-semibold ${stockFilter === 'all' ? 'bg-ink text-cream' : 'bg-white border border-sand'}`}
                >
                  Todas as Peças
                </button>
                <button
                  onClick={() => setStockFilter('low')}
                  className={`rounded px-3 py-1.5 text-xs font-semibold ${stockFilter === 'low' ? 'bg-cta text-cream' : 'bg-white border border-sand'}`}
                >
                  Estoque Baixo (≤ 5)
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded border border-sand bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-sand bg-sand/30 font-semibold uppercase tracking-wider text-ink/75">
                  <tr>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">Produto</th>
                    <th className="p-3.5">Categoria</th>
                    <th className="p-3.5">Tecido</th>
                    <th className="p-3.5">Preço Venda</th>
                    <th className="p-3.5">Cores Ativas</th>
                    <th className="p-3.5">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {products.map((p) => {
                    const totalP = p.cores.reduce((acc, c) => acc + p.tamanhos.reduce((sub, t) => sub + (Number.isFinite(getStock(p, c, t)) ? getStock(p, c, t) : 0), 0), 0);
                    return (
                      <tr key={p.sku} className="hover:bg-sand/20">
                        <td className="p-3.5 font-bold text-cta">{p.sku}</td>
                        <td className="p-3.5 font-semibold text-ink">{p.nome}</td>
                        <td className="p-3.5 text-ink/80">{p.categoria}</td>
                        <td className="p-3.5 text-ink/80">{p.tecido}</td>
                        <td className="p-3.5 font-bold text-ink">{money(p.preco)}</td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5">
                            {p.cores.slice(0, 5).map((c) => (
                              <span
                                key={c}
                                className="h-4 w-4 rounded-full border border-ink/20"
                                style={{ backgroundColor: colorHex(c) }}
                                title={c}
                              />
                            ))}
                            {p.cores.length > 5 && <span className="text-ink/60 text-[10px]">+{p.cores.length - 5}</span>}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <button
                            onClick={() => setSelectedSku(selectedSku === p.sku ? null : p.sku)}
                            className="text-xs font-semibold text-cta underline hover:text-ink"
                          >
                            {selectedSku === p.sku ? 'Fechar Grade' : `Ver Grade (${totalP} un)`}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* GRADE DETALHADA DO SKU SELECIONADO */}
            {selectedSku && bySku[selectedSku] && (
              <div className="rounded border-2 border-cta/40 bg-white p-6 shadow-md">
                <div className="flex items-center justify-between border-b border-sand pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-ink">{bySku[selectedSku].nome} ({selectedSku})</h3>
                    <p className="text-xs text-ink/70">Tecido: {bySku[selectedSku].tecido} · Preço: {money(bySku[selectedSku].preco)}</p>
                  </div>
                  <button onClick={() => setSelectedSku(null)} className="btn-ghost text-xs py-1 px-3">Fechar</button>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-center text-xs">
                    <thead className="bg-sand/30 font-bold border-b border-sand">
                      <tr>
                        <th className="text-left p-2.5">Cor</th>
                        {bySku[selectedSku].tamanhos.map((t) => (
                          <th key={t} className="p-2.5">Tam {t}</th>
                        ))}
                        <th className="p-2.5 font-bold">Subtotal Cor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand">
                      {bySku[selectedSku].cores.map((c) => {
                        let subTotalCor = 0;
                        return (
                          <tr key={c} className="hover:bg-sand/10">
                            <td className="text-left p-2.5 font-semibold flex items-center gap-2">
                              <span className="h-3.5 w-3.5 rounded-full border border-ink/20" style={{ backgroundColor: colorHex(c) }} />
                              {c}
                            </td>
                            {bySku[selectedSku].tamanhos.map((t) => {
                              const q = getStock(bySku[selectedSku], c, t);
                              subTotalCor += q;
                              return (
                                <td key={t} className={`p-2.5 font-medium ${q === 0 ? 'text-red-500 line-through' : q <= 5 ? 'text-amber-600 font-bold' : 'text-ink'}`}>
                                  {q}
                                </td>
                              );
                            })}
                            <td className="p-2.5 font-bold text-cta">{subTotalCor} un.</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ABA 3: CONFIGURAÇÕES DA LOJA */}
        {tab === 'config' && (
          <div className="max-w-2xl rounded border border-sand bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Configurações Operacionais da Loja</h2>
            <p className="text-xs text-ink/70 mt-1">Defina os dados reais para faturamento, recebimento e contato.</p>

            <form onSubmit={handleSaveConfig} className="mt-6 space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink/80">Chave Pix para Recebimentos</label>
                <input
                  type="text"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="Ex: CNPJ, e-mail ou chave aleatória"
                  className="mt-1.5 w-full rounded border border-sand px-3.5 py-2.5 text-sm outline-none focus:border-cta"
                />
                <span className="text-[11px] text-ink/60">Essa chave será exibida para os clientes copiarem no checkout Pix.</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink/80">WhatsApp Comercial de Atendimento</label>
                <input
                  type="text"
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  placeholder="Ex: 5511999999999 (com DDI e DDD)"
                  className="mt-1.5 w-full rounded border border-sand px-3.5 py-2.5 text-sm outline-none focus:border-cta"
                />
                <span className="text-[11px] text-ink/60">Número que recebe os pedidos formatados e as dúvidas de clientes.</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink/80">Valor Mínimo para Frete Grátis (R$)</label>
                <input
                  type="number"
                  value={freeShippingThreshold}
                  onChange={(e) => setFreeShippingThreshold(e.target.value)}
                  placeholder="Ex: 199"
                  className="mt-1.5 w-full rounded border border-sand px-3.5 py-2.5 text-sm outline-none focus:border-cta"
                />
                <span className="text-[11px] text-ink/60">Pedidos acima desse valor terão opção de PAC Grátis no simulador.</span>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button type="submit" className="btn-cta text-sm py-2.5 px-6">
                  Salvar Configurações
                </button>
                {configSaved && <span className="text-xs font-bold text-green-700">✓ Configurações salvas com sucesso!</span>}
              </div>
            </form>
          </div>
        )}

        {/* ABA 4: GUIA COMPLETO DO E-COMMERCE */}
        {tab === 'guide' && (
          <div className="space-y-6 max-w-4xl">
            <div className="rounded border border-sand bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-ink">Checklist Completo: O Que Todo E-commerce de Roupa Deve Ter</h2>
              <p className="mt-1 text-sm text-ink/75">
                Diferença detalhada entre <strong>O que a pessoa vê</strong> (experiência de compra do cliente) e <strong>O que só o dono da loja vê</strong> (backoffice e gestão).
              </p>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {/* Coluna 1: O que a pessoa vê */}
                <div className="rounded border border-sand/80 bg-sand/20 p-5">
                  <h3 className="font-bold text-base text-cta flex items-center gap-2">
                    <span>👁️</span> O Que o Cliente Vê (Frontend)
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-ink/85 leading-relaxed">
                    <li>✅ <strong>Banner promocional responsivo e sem cortes:</strong> Mostra claramente a coleção, kit e descontos.</li>
                    <li>✅ <strong>Guia de Medidas oficial:</strong> Elimina a principal dúvida do cliente ao comprar roupa online e reduz trocas em até 40%.</li>
                    <li>✅ <strong>Fotos reais de todas as cores:</strong> Nunca exibir silhueta vazia; mostrar a peça no corpo em cada variação de cor.</li>
                    <li>✅ <strong>Simulador de Frete por CEP:</strong> O cliente descobre o prazo e valor dos Correios antes de finalizar.</li>
                    <li>✅ <strong>Selos de Confiança visíveis:</strong> Pix com desconto, parcelamento sem juros, compra criptografada, 1ª troca grátis em 7 dias.</li>
                    <li>✅ <strong>Suporte e WhatsApp acessível:</strong> Botão flutuante em todas as telas para tirar dúvidas rápidas sobre tecido e caimento.</li>
                    <li>✅ <strong>Checkout transparente e ágil:</strong> Sacola sempre salva, cupom de desconto e fechamento rápido via WhatsApp ou Pix.</li>
                    <li>✅ <strong>Páginas institucionais de segurança:</strong> Trocas e Devoluções (conforme Código de Defesa do Consumidor), Política de Envio e Privacidade (LGPD).</li>
                  </ul>
                </div>

                {/* Coluna 2: O que só você vê */}
                <div className="rounded border border-sand/80 bg-sand/20 p-5">
                  <h3 className="font-bold text-base text-ink flex items-center gap-2">
                    <span>🔒</span> O Que Só Você Vê (Backoffice / Gestão)
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-ink/85 leading-relaxed">
                    <li>✅ <strong>Painel de Pedidos:</strong> Acompanhamento de cada venda, dados do cliente, endereço completo e status da remessa.</li>
                    <li>✅ <strong>Controle de Estoque Físico:</strong> Quantidade exata de cada cor e tamanho (P a GG) para nunca vender o que não tem.</li>
                    <li>✅ <strong>Alerta de Estoque Baixo:</strong> Notificação quando restam poucas unidades para programar reposição de corte/costura.</li>
                    <li>✅ <strong>Gestão Financeira & Ticket Médio:</strong> Margem de atacado vs varejo, faturamento diário e mensal.</li>
                    <li>✅ <strong>Integração de Pagamento Real:</strong> Conta no Mercado Pago, Asaas ou Stripe para receber via Pix automático e cartão com split.</li>
                    <li>✅ <strong>Emissão de Etiquetas de Frete:</strong> Conexão com Melhor Envio ou Correios Fácil para gerar etiquetas com desconto sem pegar fila na agência.</li>
                  </ul>
                </div>
              </div>

              {/* Próximos passos de publicação */}
              <div className="mt-6 rounded border border-sand bg-cream p-5">
                <h3 className="font-bold text-base text-ink">Passo a Passo para Colocar no Ar Oficialmente:</h3>
                <ol className="mt-3 list-decimal pl-5 space-y-2 text-xs text-ink/80 leading-relaxed">
                  <li><strong>Registrar o domínio:</strong> Compre seu domínio no Registro.br (ex: <code>lisalabelle.com.br</code>, cerca de R$ 40/ano).</li>
                  <li><strong>Hospedagem gratuita na Vercel:</strong> Conecte esta pasta à Vercel para publicação automática com certificado SSL grátis (o cadeado verde).</li>
                  <li><strong>WhatsApp Business:</strong> Configure um WhatsApp Business oficial com catálogo sincronizado e mensagem de saudação automática.</li>
                  <li><strong>Conta no Melhor Envio:</strong> Cadastre sua confecção no <code>melhorenvio.com.br</code> para ter até 60% de desconto no frete do Sedex e Jadlog.</li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
