import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { moneyFromCents } from '../lib/format';

const campo = 'w-full rounded border border-sand bg-white px-3 py-2 text-sm outline-none focus:border-cta';

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
  } catch {
    const err = new Error('O painel não conseguiu falar com o servidor. Tente de novo em instantes.');
    err.status = 0;
    throw err;
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(
      (data && data.erro) || (
        res.status === 401
          ? 'E-mail ou senha incorretos.'
          : 'O painel não conseguiu falar com o servidor. Tente de novo em instantes.'
      ),
    );
    err.status = res.status;
    throw err;
  }
  return data || {};
}

function reaisParaCentavos(valor) {
  const limpo = String(valor || '').trim();
  if (!limpo) return '';
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  const cents = Math.round(Number(normal) * 100);
  return Number.isInteger(cents) && cents >= 0 ? String(cents) : '';
}

const VAZIO = {
  nome: '', descricao: '', preco: '', ativo: true, categoriaId: '', novaCategoria: '',
  opcoes: 'Cor, Tamanho', variantes: [{ atributos: {}, estoque: 0 }], imagens: [],
};

export default function Painel() {
  const [modo, setModo] = useState('carregando');
  const [aba, setAba] = useState('pedidos');
  const [erro, setErro] = useState('');
  const [login, setLogin] = useState({ email: '', password: '' });
  const [pedidos, setPedidos] = useState([]);
  const [catalogo, setCatalogo] = useState({ products: [], categories: [] });
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(VAZIO);
  const [config, setConfig] = useState({});
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    api('/api/admin/session')
      .then(() => setModo('app'))
      .catch((err) => {
        if (err.status === 503) {
          setModo('sem-config');
          return;
        }
        setModo('login');
        if (err.status !== 401) setErro(err.message);
      });
  }, []);

  useEffect(() => {
    if (modo !== 'app') return;
    setErro('');
    if (aba === 'pedidos') api('/api/admin/pedidos').then(setPedidos).catch((err) => setErro(err.message));
    if (aba === 'produtos') api('/api/admin/catalogo').then(setCatalogo).catch((err) => setErro(err.message));
    if (aba === 'loja') api('/api/admin/configuracoes').then(setConfig).catch((err) => setErro(err.message));
  }, [modo, aba]);

  const entrar = async (event) => {
    event.preventDefault();
    setErro('');
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify(login) });
      setModo('app');
    } catch (err) {
      if (err.status === 503) {
        setModo('sem-config');
        setErro('');
        return;
      }
      setErro(err.message);
    }
  };

  const sair = async () => {
    await api('/api/admin/logout', { method: 'POST', body: '{}' });
    setModo('login');
  };

  const abrir = (product) => {
    setEditando(product?.id || 'novo');
    if (!product) {
      setForm(VAZIO);
      return;
    }
    setForm({
      nome: product.name,
      descricao: product.description || '',
      preco: (product.price_cents / 100).toFixed(2).replace('.', ','),
      ativo: product.active,
      categoriaId: product.category_id || '',
      novaCategoria: '',
      opcoes: (product.option_order || []).join(', '),
      variantes: (product.product_variants || []).filter((v) => v.active).map((v) => ({
        id: v.id, atributos: v.attributes || {}, estoque: v.stock,
      })),
      imagens: (product.product_images || []).slice().sort((a, b) => a.position - b.position).map((img) => ({
        url: img.url, alt: img.alt || '', cor: img.color || '', posicao: img.position,
      })),
    });
  };

  const opcoes = form.opcoes.split(',').map((item) => item.trim()).filter(Boolean);

  const salvarProduto = async (event) => {
    event.preventDefault();
    setErro('');
    const body = {
      nome: form.nome,
      descricao: form.descricao,
      preco: form.preco,
      ativo: form.ativo,
      categoriaId: form.categoriaId || null,
      novaCategoria: form.novaCategoria,
      opcoes,
      variantes: opcoes.length ? form.variantes : [{ estoque: Number(form.variantes[0]?.estoque || 0), atributos: {} }],
      imagens: form.imagens,
    };
    try {
      if (editando === 'novo') await api('/api/admin/produtos', { method: 'POST', body: JSON.stringify(body) });
      else await api(`/api/admin/produtos/${editando}`, { method: 'PUT', body: JSON.stringify(body) });
      setEditando(null);
      setCatalogo(await api('/api/admin/catalogo'));
      setAviso('Produto salvo.');
    } catch (err) {
      setErro(err.message);
    }
  };

  const enviarFoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const dataBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(new Error('Não foi possível ler a foto.'));
      reader.readAsDataURL(file);
    });
    try {
      const salva = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ dataBase64 }) });
      setForm((atual) => ({
        ...atual,
        imagens: [...atual.imagens, { url: salva.url, alt: atual.nome, cor: '', posicao: atual.imagens.length }],
      }));
    } catch (err) {
      setErro(err.message);
    }
  };

  const acaoPedido = async (code, acao) => {
    setErro('');
    try {
      await api(`/api/admin/pedidos/${code}/${acao}`, { method: 'POST', body: '{}' });
      setPedidos(await api('/api/admin/pedidos'));
    } catch (err) {
      setErro(err.message);
    }
  };

  const salvarLoja = async (event) => {
    event.preventDefault();
    setErro('');
    const frete = config.frete_reais == null ? String(config.frete_centavos || '') : reaisParaCentavos(config.frete_reais);
    if (config.frete_reais != null && config.frete_reais.trim() && frete === '') {
      setErro('Informe o frete em reais, por exemplo 12,90, ou deixe em branco.');
      return;
    }
    try {
      await api('/api/admin/configuracoes', {
        method: 'PUT',
        body: JSON.stringify({
          cnpj: config.cnpj || '',
          razao_social: config.razao_social || '',
          endereco: config.endereco || '',
          email: config.email || '',
          whatsapp: config.whatsapp || '',
          prazo_envio: config.prazo_envio || '',
          frete_centavos: frete,
          mercado_livre_url: config.mercado_livre_url || '',
          instagram: config.instagram || '',
        }),
      });
      setAviso('Dados da loja salvos.');
    } catch (err) {
      setErro(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-cream">
      <Seo title="Painel" description="Acesso restrito da loja." noindex />
      <header className="border-b border-sand">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <p className="font-serif text-xl">Painel da loja</p>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/" className="text-ink/70 underline">Ver a loja</Link>
            {modo === 'app' && <button type="button" onClick={sair} className="font-semibold">Sair</button>}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6">
        {modo === 'carregando' && <p>Carregando…</p>}
        {modo === 'sem-config' && (
          <p className="max-w-xl">O acesso do painel ainda não foi configurado no servidor. Confira as variáveis de ambiente e publique de novo.</p>
        )}
        {modo === 'login' && (
          <form onSubmit={entrar} className="mx-auto grid max-w-sm gap-3">
            <h1 className="font-serif text-3xl">Entrar</h1>
            <label className="grid gap-1 text-sm font-semibold">E-mail
              <input type="email" autoComplete="username" required value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} className={campo} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Senha
              <input type="password" autoComplete="current-password" required value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} className={campo} />
            </label>
            {erro && <p className="text-sm font-semibold text-cta" role="alert">{erro}</p>}
            <button className="btn-cta" type="submit">Entrar</button>
          </form>
        )}

        {modo === 'app' && (
          <>
            <div className="flex gap-2 overflow-x-auto">
              {[['pedidos', 'Pedidos'], ['produtos', 'Produtos'], ['loja', 'Dados da loja']].map(([id, rotulo]) => (
                <button key={id} type="button" onClick={() => { setAba(id); setEditando(null); setErro(''); }} className={`min-h-11 shrink-0 border px-4 font-semibold ${aba === id ? 'border-ink bg-ink text-cream' : 'border-sand'}`}>
                  {rotulo}
                </button>
              ))}
            </div>
            {erro && <p className="mt-4 text-sm font-semibold text-cta" role="alert">{erro}</p>}
            {aviso && <p className="mt-4 text-sm font-semibold text-green-800">{aviso}</p>}

            {aba === 'pedidos' && (
              <div className="mt-6 grid gap-4">
                {pedidos.length === 0 && <p>Nenhum pedido ainda.</p>}
                {pedidos.map((pedido) => (
                  <article key={pedido.code} className="border border-sand bg-white p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-semibold">{pedido.code}</h2>
                      <span className="text-sm">{rotuloStatus(pedido.status)}</span>
                    </div>
                    <p className="mt-1 text-sm text-ink/75">{new Date(pedido.created_at).toLocaleString('pt-BR')} · {pedido.customer_name}</p>
                    <p className="text-sm text-ink/75">{pedido.customer_email} · {pedido.customer_phone}</p>
                    <ul className="mt-3 text-sm">
                      {(pedido.order_items || []).map((item, index) => (
                        <li key={index}>{item.quantity}× {item.name} {resumo(item.attributes)}</li>
                      ))}
                    </ul>
                    <p className="mt-2 font-semibold">{moneyFromCents(pedido.total_cents)}</p>
                    {pedido.attention && <p className="mt-2 text-sm text-cta">{pedido.attention}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pedido.status === 'pago' && <button type="button" className="btn-ghost px-4 py-2" onClick={() => acaoPedido(pedido.code, 'enviado')}>Marcar enviado</button>}
                      {pedido.status === 'pendente' && <button type="button" className="btn-ghost px-4 py-2" onClick={() => acaoPedido(pedido.code, 'cancelar')}>Cancelar</button>}
                      {(pedido.status === 'pago' || pedido.status === 'enviado') && <button type="button" className="btn-ghost px-4 py-2" onClick={() => acaoPedido(pedido.code, 'estornar')}>Registrar estorno</button>}
                      {pedido.receipt_url && <a className="inline-flex min-h-12 items-center px-2 text-sm font-semibold text-cta underline" href={pedido.receipt_url} target="_blank" rel="noreferrer">Comprovante</a>}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {aba === 'produtos' && !editando && (
              <div className="mt-6">
                <button type="button" className="btn-cta" onClick={() => abrir(null)}>Novo produto</button>
                <div className="mt-4 grid gap-3">
                  {catalogo.products.map((product) => {
                    const estoque = (product.product_variants || []).reduce((sum, variant) => sum + (variant.active ? variant.stock : 0), 0);
                    return (
                      <article key={product.id} className="flex flex-col gap-3 border border-sand bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="font-semibold">{product.name}</h2>
                          <p className="text-sm text-ink/70">{moneyFromCents(product.price_cents)} · {estoque} em estoque · {product.active ? 'à venda' : 'pausado'}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="btn-ghost px-4 py-2" onClick={() => abrir(product)}>Editar</button>
                          <button type="button" className="btn-ghost px-4 py-2" onClick={() => api(`/api/admin/produtos/${product.id}`, { method: 'PUT', body: JSON.stringify(payloadPausa(product)) }).then(() => api('/api/admin/catalogo').then(setCatalogo)).catch((err) => setErro(err.message))}>
                            {product.active ? 'Pausar' : 'Publicar'}
                          </button>
                          <button type="button" className="btn-ghost px-4 py-2" onClick={() => {
                            if (window.confirm('Excluir este produto?')) {
                              api(`/api/admin/produtos/${product.id}`, { method: 'DELETE' }).then(() => api('/api/admin/catalogo').then(setCatalogo)).catch((err) => setErro(err.message));
                            }
                          }}>Excluir</button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {catalogo.categories.length > 0 && (
                  <div className="mt-8">
                    <h2 className="font-semibold">Categorias</h2>
                    <ul className="mt-2 space-y-2 text-sm">
                      {catalogo.categories.map((cat) => (
                        <li key={cat.id} className="flex items-center justify-between gap-3 border border-sand px-3 py-2">
                          <span>{cat.name}</span>
                          <button type="button" className="underline" onClick={() => api(`/api/admin/categorias/${cat.id}`, { method: 'DELETE' }).then(() => api('/api/admin/catalogo').then(setCatalogo)).catch((err) => setErro(err.message))}>Excluir</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {aba === 'produtos' && editando && (
              <form onSubmit={salvarProduto} className="mt-6 grid gap-4">
                <h2 className="font-serif text-2xl">{editando === 'novo' ? 'Novo produto' : 'Editar produto'}</h2>
                <label className="grid gap-1 text-sm font-semibold">Nome
                  <input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className={campo} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Descrição
                  <textarea required rows={5} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className={campo} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Preço (reais)
                  <input required value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} className={campo} inputMode="decimal" placeholder="31,90" />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Categoria
                  <select value={form.categoriaId} onChange={(e) => setForm({ ...form, categoriaId: e.target.value })} className={campo}>
                    <option value="">Sem categoria</option>
                    {catalogo.categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-semibold">Ou uma categoria nova
                  <input value={form.novaCategoria} onChange={(e) => setForm({ ...form, novaCategoria: e.target.value })} className={campo} placeholder="Jóias, Camisolas…" />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
                  À venda
                </label>
                <label className="grid gap-1 text-sm font-semibold">Opções, separadas por vírgula
                  <input value={form.opcoes} onChange={(e) => setForm({ ...form, opcoes: e.target.value })} className={campo} placeholder="Cor, Tamanho" />
                </label>
                <p className="text-sm text-ink/70">Jóia sem tamanho: deixe as opções em branco e informe só o estoque. Camisola pode ter só Tamanho.</p>
                {opcoes.length === 0 ? (
                  <label className="grid gap-1 text-sm font-semibold">Estoque
                    <input type="number" min="0" value={form.variantes[0]?.estoque ?? 0} onChange={(e) => setForm({ ...form, variantes: [{ estoque: Number(e.target.value), atributos: {} }] })} className={campo} />
                  </label>
                ) : (
                  <div className="grid gap-3">
                    {form.variantes.map((variant, index) => (
                      <div key={variant.id || index} className="grid gap-2 border border-sand p-3 sm:grid-cols-[1fr_1fr_6rem_auto]">
                        {opcoes.map((opcao) => (
                          <input key={opcao} aria-label={opcao} placeholder={opcao} value={variant.atributos?.[opcao] || ''} onChange={(e) => {
                            const variantes = form.variantes.slice();
                            variantes[index] = { ...variant, atributos: { ...variant.atributos, [opcao]: e.target.value } };
                            setForm({ ...form, variantes });
                          }} className={campo} />
                        ))}
                        <input aria-label="Estoque" type="number" min="0" value={variant.estoque} onChange={(e) => {
                          const variantes = form.variantes.slice();
                          variantes[index] = { ...variant, estoque: Number(e.target.value) };
                          setForm({ ...form, variantes });
                        }} className={campo} />
                        <button type="button" className="text-sm underline" onClick={() => setForm({ ...form, variantes: form.variantes.filter((_, i) => i !== index) })}>Remover</button>
                      </div>
                    ))}
                    <button type="button" className="btn-ghost" onClick={() => setForm({ ...form, variantes: [...form.variantes, { atributos: Object.fromEntries(opcoes.map((opcao) => [opcao, ''])), estoque: 0 }] })}>
                      Adicionar variação
                    </button>
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">Fotos</p>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={enviarFoto} className="mt-2 block w-full text-sm" />
                  <ul className="mt-3 grid gap-3">
                    {form.imagens.map((img, index) => (
                      <li key={img.url} className="flex items-center gap-3">
                        <img src={img.url} alt="" className="h-16 w-14 object-cover bg-sand" />
                        <input aria-label="Cor da foto" placeholder="Cor da foto, se houver" value={img.cor} onChange={(e) => {
                          const imagens = form.imagens.slice();
                          imagens[index] = { ...img, cor: e.target.value };
                          setForm({ ...form, imagens });
                        }} className={campo} />
                        <button type="button" className="text-sm underline" onClick={() => setForm({ ...form, imagens: form.imagens.filter((_, i) => i !== index) })}>Tirar</button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button className="btn-cta" type="submit">Salvar</button>
                  <button type="button" className="btn-ghost" onClick={() => setEditando(null)}>Cancelar</button>
                </div>
              </form>
            )}

            {aba === 'loja' && (
              <form onSubmit={salvarLoja} className="mt-6 grid max-w-xl gap-4">
                <p className="text-sm text-ink/75">Handle da InfinitePay, chave, banco e senha do painel ficam nas variáveis da Vercel. Aqui entram só os dados que o cliente vê.</p>
                {[
                  ['razao_social', 'Razão social'],
                  ['cnpj', 'CNPJ'],
                  ['endereco', 'Endereço'],
                  ['email', 'E-mail de contato'],
                  ['whatsapp', 'WhatsApp com DDI, só números'],
                  ['prazo_envio', 'Prazo de envio'],
                  ['instagram', 'Instagram'],
                  ['mercado_livre_url', 'Link do anúncio no Mercado Livre'],
                ].map(([key, rotulo]) => (
                  <label key={key} className="grid gap-1 text-sm font-semibold">{rotulo}
                    <input value={config[key] || ''} onChange={(e) => setConfig({ ...config, [key]: e.target.value })} className={campo} />
                  </label>
                ))}
                <label className="grid gap-1 text-sm font-semibold">Frete em reais. Em branco se ainda não estiver definido.
                  <input value={config.frete_reais ?? (config.frete_centavos ? (Number(config.frete_centavos) / 100).toFixed(2).replace('.', ',') : '')} onChange={(e) => setConfig({ ...config, frete_reais: e.target.value })} className={campo} placeholder="12,90" />
                </label>
                <button className="btn-cta" type="submit">Salvar dados</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function rotuloStatus(status) {
  return {
    pendente: 'Aguardando pagamento',
    pago: 'Pago',
    cancelado: 'Cancelado',
    estornado: 'Estornado',
    enviado: 'Enviado',
  }[status] || status;
}

function resumo(atributos) {
  const partes = Object.values(atributos || {}).filter(Boolean);
  return partes.length ? `(${partes.join(' · ')})` : '';
}

function payloadPausa(product) {
  return {
    nome: product.name,
    descricao: product.description,
    precoCentavos: product.price_cents,
    ativo: !product.active,
    categoriaId: product.category_id,
    opcoes: product.option_order || [],
    variantes: (product.product_variants || []).filter((v) => v.active).map((v) => ({
      id: v.id, atributos: v.attributes || {}, estoque: v.stock,
    })),
    imagens: (product.product_images || []).map((img) => ({
      url: img.url, alt: img.alt, cor: img.color || '', posicao: img.position,
    })),
  };
}
