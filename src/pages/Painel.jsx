import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { colorHex } from '../lib/colors';
import { moneyFromCents } from '../lib/format';

const campo = 'w-full rounded border border-sand bg-white px-3 py-2 text-sm outline-none focus:border-cta';

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: AbortSignal.timeout(12000),
      ...options,
    });
  } catch (err) {
    const timeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    const falha = new Error(timeout
      ? 'O painel demorou demais e não carregou. Tente de novo em instantes.'
      : 'O painel não conseguiu falar com o servidor. Tente de novo em instantes.');
    falha.status = 0;
    throw falha;
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(
      (data && data.erro) || (
        res.status === 401
          ? 'E-mail ou senha incorretos.'
          : `O painel não carregou (resposta ${res.status}). Tente de novo em instantes.`
      ),
    );
    err.status = res.status;
    throw err;
  }
  if (data == null) {
    const err = new Error(`O painel recebeu uma resposta vazia (status ${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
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
  peso: '', altura: '', largura: '', comprimento: '',
  composicao: '', cuidados: '', medidas: '', swatches: {},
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
  const [avisos, setAvisos] = useState([]);
  const [carregandoAba, setCarregandoAba] = useState(false);
  const [meErro, setMeErro] = useState('');
  const [meAlvo, setMeAlvo] = useState('');
  const [meCode, setMeCode] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [buscaProduto, setBuscaProduto] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [buscaPedido, setBuscaPedido] = useState('');
  const [filtroPedido, setFiltroPedido] = useState('todos');
  const [pedidoAberto, setPedidoAberto] = useState('');
  const [rastreio, setRastreio] = useState({});
  const [novaCategoriaNome, setNovaCategoriaNome] = useState('');
  const [editandoCategoria, setEditandoCategoria] = useState(null);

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
    if (modo !== 'app') return undefined;
    let vivo = true;
    setErro('');
    setCarregandoAba(true);
    const tratar = (err) => {
      if (!vivo) return;
      if (err.status === 401) {
        setModo('login');
        setErro('Sua sessão expirou. Entre de novo.');
        return;
      }
      setErro(err.message);
    };
    const fim = () => { if (vivo) setCarregandoAba(false); };
    if (aba === 'pedidos') {
      api('/api/admin/pedidos').then((data) => {
        if (!vivo) return;
        const lista = Array.isArray(data) ? data : data?.pedidos;
        if (!Array.isArray(lista)) {
          setPedidos([]);
          setErro('O painel não recebeu a lista de pedidos.');
          return;
        }
        setPedidos(lista);
        setAvisos(Array.isArray(data?.avisos) ? data.avisos : []);
      }).catch(tratar).finally(fim);
    } else if (aba === 'produtos' || aba === 'categorias') {
      api('/api/admin/catalogo').then((data) => {
        if (!vivo) return;
        const products = Array.isArray(data?.products) ? data.products : null;
        const categories = Array.isArray(data?.categories) ? data.categories : null;
        if (!products || !categories) {
          setErro('O painel não recebeu o catálogo.');
          return;
        }
        setCatalogo({ products, categories });
        setAvisos(Array.isArray(data.avisos) ? data.avisos : []);
      }).catch(tratar).finally(fim);
    } else if (aba === 'promocoes') {
      fim();
    } else {
      api('/api/admin/configuracoes').then((data) => {
        if (!vivo) return;
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          setErro('O painel não recebeu os dados da loja.');
          return;
        }
        setConfig(data);
        setAvisos([]);
      }).catch(tratar).finally(fim);
    }
    return () => { vivo = false; };
  }, [modo, aba]);

  useEffect(() => {
    if (modo !== 'app') return;
    api('/api/admin/pedidos').then((data) => {
      const lista = Array.isArray(data) ? data : data?.pedidos;
      if (Array.isArray(lista)) setPedidos(lista);
    }).catch(() => {});
    api('/api/admin/catalogo').then((data) => {
      if (Array.isArray(data?.products) && Array.isArray(data?.categories)) setCatalogo(data);
    }).catch(() => {});
  }, [modo]);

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
        preco: v.price_cents != null ? (v.price_cents / 100).toFixed(2).replace('.', ',') : '',
      })),
      imagens: (product.product_images || []).slice().sort((a, b) => a.position - b.position).map((img, index) => ({
        url: img.url, alt: img.alt || '', cor: img.color || '', posicao: index,
      })),
      peso: medidaCampo(product.weight_kg),
      altura: medidaCampo(product.height_cm),
      largura: medidaCampo(product.width_cm),
      comprimento: medidaCampo(product.length_cm),
      composicao: product.composition || '',
      cuidados: product.care || '',
      medidas: product.measurements || '',
      swatches: { ...(product.color_swatches || {}) },
    });
  };

  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(''), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  const opcoes = form.opcoes.split(',').map((item) => item.trim()).filter(Boolean);

  const salvarProduto = async (event) => {
    event.preventDefault();
    setErro('');
    setSalvando(true);
    const body = {
      nome: form.nome,
      descricao: form.descricao,
      preco: form.preco,
      ativo: form.ativo,
      categoriaId: form.categoriaId || null,
      novaCategoria: form.novaCategoria,
      opcoes,
      variantes: (opcoes.length ? form.variantes : [{ estoque: Number(form.variantes[0]?.estoque || 0), atributos: {} }])
        .map((v) => ({ ...v, precoCentavos: v.preco ? Number(reaisParaCentavos(v.preco)) || null : null })),
      imagens: form.imagens.map((img, index) => ({ ...img, posicao: index })),
      pesoKg: form.peso,
      alturaCm: form.altura,
      larguraCm: form.largura,
      comprimentoCm: form.comprimento,
      composicao: form.composicao,
      cuidados: form.cuidados,
      medidas: form.medidas,
      coresHex: form.swatches,
    };
    try {
      if (editando === 'novo') await api('/api/admin/produtos', { method: 'POST', body: JSON.stringify(body) });
      else await api(`/api/admin/produtos/${editando}`, { method: 'PUT', body: JSON.stringify(body) });
      setEditando(null);
      setCatalogo(await api('/api/admin/catalogo'));
      setAviso('Produto salvo. Já vale na loja.');
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  };

  const duplicarProduto = async (product) => {
    if (!window.confirm(`Duplicar "${product.name}"? A cópia nasce pausada, para você ajustar antes de publicar.`)) return;
    setErro('');
    setSalvando(true);
    try {
      const payload = payloadPausa(product);
      await api('/api/admin/produtos', {
        method: 'POST',
        body: JSON.stringify({ ...payload, nome: `${product.name} (cópia)`, ativo: false, slug: '' }),
      });
      setCatalogo(await api('/api/admin/catalogo'));
      setAviso('Produto duplicado e pausado. Edite a cópia e publique quando estiver pronta.');
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  };

  const recarregar = async () => {
    setErro('');
    setCarregandoAba(true);
    try {
      if (aba === 'pedidos') {
        const data = await api('/api/admin/pedidos');
        setPedidos(Array.isArray(data) ? data : data.pedidos || []);
      } else if (aba === 'produtos' || aba === 'categorias') {
        setCatalogo(await api('/api/admin/catalogo'));
      } else if (aba === 'loja') {
        setConfig(await api('/api/admin/configuracoes'));
      }
      setAviso('Lista atualizada.');
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregandoAba(false);
    }
  };

  const salvarCategoria = async (event) => {
    event.preventDefault();
    setErro('');
    setSalvando(true);
    try {
      if (editandoCategoria) {
        await api(`/api/admin/categorias/${editandoCategoria}`, { method: 'PUT', body: JSON.stringify({ nome: novaCategoriaNome }) });
        setAviso('Categoria salva.');
      } else {
        await api('/api/admin/categorias', { method: 'POST', body: JSON.stringify({ nome: novaCategoriaNome }) });
        setAviso('Categoria criada.');
      }
      setNovaCategoriaNome('');
      setEditandoCategoria(null);
      setCatalogo(await api('/api/admin/catalogo'));
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  };

  const salvarRastreio = async (code) => {
    setErro('');
    setSalvando(true);
    try {
      await api(`/api/admin/pedidos/${code}/rastreio`, {
        method: 'POST',
        body: JSON.stringify({ rastreio: rastreio[code] ?? '' }),
      });
      const data = await api('/api/admin/pedidos');
      setPedidos(Array.isArray(data) ? data : data.pedidos || []);
      setAviso(`Rastreio do pedido ${code} salvo.`);
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  };

  const enviarFoto = async (event) => {
    const files = [...(event.target.files || [])];
    event.target.value = '';
    for (const file of files) {
      await subirFoto(file, (salva, atual) => ({
        ...atual,
        imagens: [...atual.imagens, { url: salva.url, alt: atual.nome, cor: atual.corUpload || '', posicao: atual.imagens.length }],
      }));
    }
  };

  const trocarFoto = async (index, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await subirFoto(file, (salva, atual) => {
      const imagens = atual.imagens.slice();
      imagens[index] = { ...imagens[index], url: salva.url };
      return { ...atual, imagens };
    });
  };

  const subirFoto = async (file, aplicar) => {
    const dataBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(new Error('Não foi possível ler a foto.'));
      reader.readAsDataURL(file);
    });
    try {
      const salva = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ dataBase64 }) });
      setForm((atual) => aplicar(salva, atual));
    } catch (err) {
      setErro(err.message);
    }
  };

  const alterarFoto = (index, patch) => {
    setForm((atual) => {
      const imagens = atual.imagens.slice();
      imagens[index] = { ...imagens[index], ...patch };
      return { ...atual, imagens };
    });
  };

  const moverFoto = (index, direcao) => {
    setForm((atual) => {
      const foto = atual.imagens[index];
      if (!foto) return atual;
      const mesmos = atual.imagens
        .map((img, i) => ({ img, i }))
        .filter((item) => (item.img.cor || '') === (foto.cor || ''));
      const posicao = mesmos.findIndex((item) => item.i === index);
      const vizinho = mesmos[posicao + direcao];
      if (!vizinho) return atual;
      const imagens = atual.imagens.slice();
      const troca = imagens[index];
      imagens[index] = imagens[vizinho.i];
      imagens[vizinho.i] = troca;
      return { ...atual, imagens: reindexar(imagens) };
    });
  };

  const acaoPedido = async (code, acao) => {
    setErro('');
    try {
      await api(`/api/admin/pedidos/${code}/${acao}`, { method: 'POST', body: '{}' });
      const data = await api('/api/admin/pedidos');
      setPedidos(Array.isArray(data) ? data : data.pedidos || []);
    } catch (err) {
      setErro(err.message);
    }
  };

  const excluirPedido = async (pedido) => {
    const pago = pedido.status === 'pago' || pedido.status === 'enviado';
    const avisoPago = pago
      ? '\n\nAtenção: pedido pago: o estoque volta e o registro some; estorno na InfinitePay é separado, feito no app dela.'
      : '';
    const digitado = window.prompt(
      `Excluir o pedido ${pedido.code}? Isso apaga o registro de vez e não tem volta.${avisoPago}\n\nDigite o código do pedido para confirmar:`,
    );
    if (digitado == null) return;
    if (digitado.trim() !== pedido.code) {
      setErro(`O código digitado não confere. O pedido ${pedido.code} não foi excluído.`);
      return;
    }
    setErro('');
    try {
      await api(`/api/admin/pedidos/${pedido.code}`, {
        method: 'DELETE',
        body: JSON.stringify({ confirmacao: digitado.trim() }),
      });
      setPedidos((atual) => (Array.isArray(atual) ? atual : []).filter((item) => item.code !== pedido.code));
      if (pedidoAberto === pedido.code) setPedidoAberto('');
      setAviso(`Pedido ${pedido.code} excluído.`);
    } catch (err) {
      setErro(err.message);
    }
  };

  const mandarMelhorEnvio = async (code) => {
    setMeErro('');
    setMeAlvo(code);
    setMeCode(code);
    try {
      const data = await api(`/api/admin/pedidos/${code}/melhor-envio`, { method: 'POST', body: '{}' });
      setAviso(data.mensagem || 'Pedido colocado no carrinho do Melhor Envio.');
      const lista = await api('/api/admin/pedidos');
      setPedidos(Array.isArray(lista) ? lista : lista.pedidos || []);
    } catch (err) {
      setMeErro(err.message);
    } finally {
      setMeCode('');
    }
  };

  const salvarLoja = async (event) => {
    event.preventDefault();
    setErro('');
    const frete = config.frete_reais == null ? String(config.frete_centavos || '') : reaisParaCentavos(config.frete_reais);
    const gratis = config.gratis_reais == null ? String(config.free_shipping_min_cents || '') : reaisParaCentavos(config.gratis_reais);
    if (config.frete_reais != null && config.frete_reais.trim() && frete === '') {
      setErro('Informe o frete reserva em reais, por exemplo 12,90, ou deixe em branco.');
      return;
    }
    if (config.gratis_reais != null && config.gratis_reais.trim() && gratis === '') {
      setErro('Informe o frete grátis em reais, por exemplo 99,00, ou deixe em branco.');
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
          free_shipping_min_cents: gratis,
          cep_origem: config.cep_origem || '',
          mercado_livre_url: config.mercado_livre_url || '',
          instagram: config.instagram || '',
          remetente_nome: config.remetente_nome || '',
          remetente_telefone: config.remetente_telefone || '',
          remetente_email: config.remetente_email || '',
          remetente_documento: config.remetente_documento || '',
          remetente_endereco: config.remetente_endereco || '',
          remetente_numero: config.remetente_numero || '',
          remetente_complemento: config.remetente_complemento || '',
          remetente_bairro: config.remetente_bairro || '',
          remetente_cidade: config.remetente_cidade || '',
          remetente_uf: config.remetente_uf || '',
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
            <Link to="/" className="text-muted underline">Ver a loja</Link>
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
            <Dashboard pedidos={pedidos} catalogo={catalogo} irPara={setAba} />
            <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
              {[['pedidos', 'Pedidos'], ['produtos', 'Produtos'], ['categorias', 'Categorias'], ['promocoes', 'Promoções'], ['loja', 'Dados da loja']].map(([id, rotulo]) => (
                <button key={id} type="button" onClick={() => { setAba(id); setEditando(null); setErro(''); }} className={`min-h-11 shrink-0 border px-4 font-semibold ${aba === id ? 'border-ink bg-ink text-cream' : 'border-sand'}`}>
                  {rotulo}
                </button>
              ))}
            </div>
            {erro && <p className="mt-4 text-sm font-semibold text-cta" role="alert">{erro}</p>}
            {avisos.map((texto) => <p key={texto} className="mt-3 border border-sand bg-white p-3 text-sm" role="status">{texto}</p>)}
            <div className="mt-3 flex items-center gap-3">
              <button type="button" className="btn-ghost px-4 py-2" onClick={recarregar} disabled={carregandoAba}>
                {carregandoAba ? 'Atualizando…' : 'Atualizar lista'}
              </button>
            </div>
            {aviso && (
              <p className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded bg-ink px-4 py-3 text-center text-sm font-semibold text-cream shadow-xl" role="status">
                ✓ {aviso}
              </p>
            )}
            {carregandoAba && <p className="mt-4">Carregando…</p>}

            {aba === 'pedidos' && (
              <div className="mt-6 grid gap-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
                  <label className="grid gap-1 text-sm font-semibold">Buscar pedido
                    <input value={buscaPedido} onChange={(e) => setBuscaPedido(e.target.value)} className={campo} placeholder="Código, nome, e-mail ou telefone" />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold">Situação
                    <select value={filtroPedido} onChange={(e) => setFiltroPedido(e.target.value)} className={campo}>
                      <option value="todos">Todas</option>
                      <option value="pendente">Aguardando pagamento</option>
                      <option value="pago">Pago</option>
                      <option value="enviado">Enviado</option>
                      <option value="cancelado">Cancelado</option>
                      <option value="estornado">Estornado</option>
                    </select>
                  </label>
                </div>
                {!carregandoAba && pedidos.length === 0 && <p>Nenhum pedido ainda.</p>}
                {filtrarPedidos(pedidos, buscaPedido, filtroPedido).map((pedido) => (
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
                    <p className="mt-2 text-sm">Produtos {moneyFromCents(pedido.subtotal_cents)} · Frete {moneyFromCents(pedido.freight_cents)} · Total {moneyFromCents(pedido.total_cents)}</p>
                    {(pedido.freight_service || pedido.freight_carrier) && (
                      <p className="text-sm">
                        {[pedido.freight_carrier, pedido.freight_service].filter(Boolean).join(' · ')}
                        {Number.isInteger(pedido.freight_days) ? ` · ${pedido.freight_days} dias úteis` : ''}
                        {pedido.freight_service_id ? ` · serviço ${pedido.freight_service_id}` : ''}
                      </p>
                    )}
                    {pedido.shipping_status && <p className="text-sm font-semibold">{pedido.shipping_status}</p>}
                    {idsCarrinho(pedido).length > 0 && (
                      <p className="text-sm">
                        Código no Melhor Envio: {idsCarrinho(pedido).join(', ')}. {' '}
                        <a className="font-semibold text-cta underline" href="https://melhorenvio.com.br/carrinho" target="_blank" rel="noreferrer">Abrir o carrinho do Melhor Envio</a>
                      </p>
                    )}
                    {meAlvo === pedido.code && meErro && <p className="mt-2 text-sm font-semibold text-cta" role="alert">{meErro}</p>}
                    {pedido.status === 'pago' && !idsCarrinho(pedido).length && (
                      pedido.freight_service_id ? (
                        <button type="button" className="btn-cta mt-3" disabled={meCode === pedido.code} onClick={() => mandarMelhorEnvio(pedido.code)}>
                          {meCode === pedido.code ? 'Enviando…' : 'Mandar para o Melhor Envio'}
                        </button>
                      ) : <p className="mt-2 text-sm">Este pedido não tem um serviço do Melhor Envio. O frete foi grátis ou um valor fixo, sem cotação.</p>
                    )}
                    {pedido.attention && <p className="mt-2 text-sm text-cta">{pedido.attention}</p>}
                    <div className="mt-3 grid gap-2 border-t border-sand pt-3 sm:grid-cols-[1fr_auto] sm:items-end">
                      <label className="grid gap-1 text-sm font-semibold">Rastreio / status de envio
                        <input
                          value={rastreio[pedido.code] ?? pedido.shipping_status ?? ''}
                          onChange={(e) => setRastreio({ ...rastreio, [pedido.code]: e.target.value })}
                          className={campo}
                          placeholder="Ex.: código de rastreio ou “postado nos Correios”"
                        />
                      </label>
                      <button type="button" className="btn-ghost px-4 py-2" disabled={salvando} onClick={() => salvarRastreio(pedido.code)}>
                        Salvar rastreio
                      </button>
                    </div>
                    <button type="button" className="mt-2 min-h-11 text-sm font-semibold text-cta underline" onClick={() => setPedidoAberto(pedidoAberto === pedido.code ? '' : pedido.code)}>
                      {pedidoAberto === pedido.code ? 'Fechar detalhes' : 'Ver endereço e detalhes'}
                    </button>
                    {pedidoAberto === pedido.code && (
                      <div className="mt-2 border border-sand bg-cream p-3 text-sm">
                        <p><strong>Endereço:</strong> {enderecoTexto(pedido.address) || 'Não informado no pedido.'}</p>
                        <p className="mt-1"><strong>Pagamento:</strong> {pedido.capture_method || '—'}{pedido.paid_at ? ` · pago em ${new Date(pedido.paid_at).toLocaleString('pt-BR')}` : ''}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" className="btn-ghost px-4 py-2" onClick={() => navigator.clipboard?.writeText(pedido.code).then(() => setAviso('Código do pedido copiado.')).catch(() => {})}>
                            Copiar código
                          </button>
                          {pedido.customer_phone && (
                            <a className="btn-ghost px-4 py-2" target="_blank" rel="noreferrer" href={`https://wa.me/${String(pedido.customer_phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Olá, ${pedido.customer_name || ''}! É da Lisa La Belle, sobre o pedido ${pedido.code}.`)}`}>
                              Chamar no WhatsApp
                            </a>
                          )}
                          {pedido.customer_email && (
                            <a className="btn-ghost px-4 py-2" href={`mailto:${pedido.customer_email}?subject=${encodeURIComponent(`Pedido ${pedido.code} — Lisa La Belle`)}`}>
                              Enviar e-mail
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pedido.status === 'pago' && <button type="button" className="btn-ghost px-4 py-2" onClick={() => acaoPedido(pedido.code, 'enviado')}>Marcar enviado</button>}
                      {pedido.status === 'pendente' && <button type="button" className="btn-ghost px-4 py-2" onClick={() => acaoPedido(pedido.code, 'cancelar')}>Cancelar</button>}
                      {(pedido.status === 'pago' || pedido.status === 'enviado') && <button type="button" className="btn-ghost px-4 py-2" onClick={() => acaoPedido(pedido.code, 'estornar')}>Registrar estorno</button>}
                      {pedido.receipt_url && <a className="inline-flex min-h-12 items-center px-2 text-sm font-semibold text-cta underline" href={pedido.receipt_url} target="_blank" rel="noreferrer">Comprovante</a>}
                      <button type="button" className="btn-ghost px-4 py-2 font-semibold text-red-700" onClick={() => excluirPedido(pedido)}>Excluir</button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {aba === 'produtos' && !editando && (
              <div className="mt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className="btn-cta" onClick={() => abrir(null)}>+ Novo produto</button>
                  <p className="text-sm text-ink/75">{catalogo.products.length} produtos cadastrados</p>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <label className="grid gap-1 text-sm font-semibold">Buscar produto
                    <input value={buscaProduto} onChange={(e) => setBuscaProduto(e.target.value)} className={campo} placeholder="Nome do produto" />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold">Categoria
                    <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} className={campo}>
                      <option value="">Todas</option>
                      {catalogo.categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-semibold">Situação
                    <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} className={campo}>
                      <option value="todos">Todos</option>
                      <option value="ativo">À venda</option>
                      <option value="pausado">Pausado</option>
                      <option value="sem-estoque">Sem estoque</option>
                      <option value="com-estoque">Com estoque</option>
                    </select>
                  </label>
                </div>
                <div className="mt-4 grid gap-3">
                  {filtrarProdutos(catalogo.products, buscaProduto, filtroCategoria, filtroStatus).map((product) => {
                    const estoque = (product.product_variants || []).reduce((sum, variant) => sum + (variant.active ? variant.stock : 0), 0);
                    return (
                      <article key={product.id} className="flex flex-col gap-3 border border-sand bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          {product.product_images?.[0]?.url
                            ? <img src={product.product_images[0].url} alt="" className="h-16 w-14 shrink-0 rounded object-cover" />
                            : <span className="flex h-16 w-14 shrink-0 items-center justify-center rounded bg-sand text-xs font-semibold">Sem foto</span>}
                          <div>
                            <h2 className="font-semibold">{product.name}</h2>
                            <p className="text-sm text-ink/75">
                              {moneyFromCents(product.price_cents)} ·{' '}
                              <span className={estoque === 0 ? 'font-bold text-cta' : ''}>{estoque} em estoque</span>
                              {' '}· {product.active ? 'à venda' : 'pausado'}
                              {product.categories?.name ? ` · ${product.categories.name}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="btn-ghost px-4 py-2" onClick={() => abrir(product)}>Editar</button>
                          <button type="button" className="btn-ghost px-4 py-2" disabled={salvando} onClick={() => duplicarProduto(product)}>Duplicar</button>
                          <Link to={`/produto/${product.slug}`} target="_blank" className="btn-ghost px-4 py-2">Ver na loja</Link>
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
                          <button type="button" className="underline" onClick={() => { if (window.confirm(`Excluir a categoria ${cat.name}?`)) api(`/api/admin/categorias/${cat.id}`, { method: 'DELETE' }).then(() => api('/api/admin/catalogo').then(setCatalogo)).catch((err) => setErro(err.message)); }}>Excluir</button>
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
                <label className="grid gap-1 text-sm font-semibold">Composição
                  <input value={form.composicao} onChange={(e) => setForm({ ...form, composicao: e.target.value })} className={campo} placeholder="Tactel" />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Cuidados
                  <textarea rows={3} value={form.cuidados} onChange={(e) => setForm({ ...form, cuidados: e.target.value })} className={campo} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Medidas da peça
                  <textarea rows={4} value={form.medidas || ''} onChange={(e) => setForm({ ...form, medidas: e.target.value })} className={campo} placeholder="Deixe em branco até medir a peça. O texto aparece na guia de medidas." />
                </label>
                <p className="border border-sand bg-white p-3 text-sm text-ink/80">
                  Preço promocional com preço antigo riscado ainda não existe no banco.
                  Por enquanto, baixe o preço aqui (ou o preço de uma variação abaixo) —
                  a loja mostra o preço novo, sem riscar o antigo.
                </p>
                <label className="grid gap-1 text-sm font-semibold">Preço (reais)
                  <input required value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} className={campo} inputMode="decimal" placeholder="31,90" />
                </label>
                <fieldset className="grid gap-3 border border-sand p-3">
                  <legend className="px-1 text-sm font-semibold">Envio</legend>
                  <p className="text-sm text-muted">Vazio usa o padrão da categoria. Shorts e camisolas: 0,3 kg e 4 x 25 x 30 cm. Bijuterias e jóias: 0,1 kg e 2 x 11 x 16 cm.</p>
                  <div className="grid gap-3 sm:grid-cols-4">
                    {[
                      ['peso', 'Peso (kg)'],
                      ['altura', 'Altura (cm)'],
                      ['largura', 'Largura (cm)'],
                      ['comprimento', 'Comprimento (cm)'],
                    ].map(([key, rotulo]) => (
                      <label key={key} className="grid gap-1 text-sm font-semibold">{rotulo}
                        <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={campo} inputMode="decimal" />
                      </label>
                    ))}
                  </div>
                </fieldset>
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
                <p className="text-sm text-muted">Jóia sem tamanho: deixe as opções em branco e informe só o estoque. Camisola pode ter Cor e Tamanho. Estoque 0 deixa a peça visível e indisponível: não invente quantidade. Para vender outro tamanho da mesma peça, adicione uma variação.</p>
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
                        <label className="grid gap-1 text-sm font-semibold">Estoque
                          <input aria-label="Estoque" type="number" min="0" value={variant.estoque} onChange={(e) => {
                            const variantes = form.variantes.slice();
                            variantes[index] = { ...variant, estoque: Number(e.target.value) };
                            setForm({ ...form, variantes });
                          }} className={campo} />
                        </label>
                        <label className="grid gap-1 text-sm font-semibold">Preço desta variação (opcional)
                          <input aria-label="Preço desta variação" value={variant.preco || ''} placeholder="Igual ao preço do produto" inputMode="decimal" onChange={(e) => {
                            const variantes = form.variantes.slice();
                            variantes[index] = { ...variant, preco: e.target.value };
                            setForm({ ...form, variantes });
                          }} className={campo} />
                        </label>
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
                  <p className="mt-1 text-sm text-muted">Envie, troque, reordene ou tire a foto desta peça. Tirar daqui não apaga o arquivo. A primeira foto de cada cor é a principal.</p>
                  {form.imagens.some((img) => String(img.url).includes('/fotos/short/verde.webp')) && (
                    <p className="mt-2 text-sm">A foto verde.webp é um verde-limão, diferente de verde-2 e verde-3. Coloque verde-2.webp como a primeira da cor Verde.</p>
                  )}
                  <label className="mt-3 grid gap-1 text-sm font-semibold">Cor da próxima foto
                    <select value={form.corUpload || ''} onChange={(e) => setForm({ ...form, corUpload: e.target.value })} className={campo}>
                      <option value="">Sem cor específica</option>
                      {coresDoForm(form).map((cor) => <option key={cor}>{cor}</option>)}
                    </select>
                  </label>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={enviarFoto} className="mt-2 block w-full text-sm" />
                  <ul className="mt-3 grid gap-3">
                    {form.imagens.map((img, index) => (
                      <li key={`${img.url}-${index}`} className="grid gap-2 border border-sand p-3 sm:grid-cols-[4.5rem_1fr]">
                        <img src={img.url} alt="" className="h-20 w-16 bg-sand object-contain" />
                        <div className="grid gap-2">
                          <label className="grid gap-1 text-sm font-semibold">Cor
                            <input aria-label="Cor da foto" value={img.cor} onChange={(e) => alterarFoto(index, { cor: e.target.value })} className={campo} />
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" className="min-h-11 px-2 underline" onClick={() => moverFoto(index, -1)}>Subir</button>
                            <button type="button" className="min-h-11 px-2 underline" onClick={() => moverFoto(index, 1)}>Descer</button>
                            <label className="inline-flex min-h-11 cursor-pointer items-center underline">
                              Trocar
                              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => trocarFoto(index, event)} />
                            </label>
                            <button type="button" className="min-h-11 px-2 underline" onClick={() => setForm({ ...form, imagens: reindexar(form.imagens.filter((_, i) => i !== index)) })}>Tirar da peça</button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                {coresDoForm(form).length > 0 && (
                  <fieldset className="grid gap-3 border border-sand p-3">
                    <legend className="px-1 text-sm font-semibold">Cores das amostras</legend>
                    <p className="text-sm text-muted">O nome muda a cor nas variações e nas fotos. O código pinta a bolinha na loja.</p>
                    {coresDoForm(form).map((cor, indice) => (
                      <div key={indice} className="grid items-center gap-2 sm:grid-cols-[1fr_8rem_3rem]">
                        <input aria-label={`Nome da cor ${cor}`} value={cor} onChange={(e) => setForm(renomearCor(form, cor, e.target.value))} className={campo} />
                        <input aria-label={`Código da cor ${cor}`} value={form.swatches?.[cor] || colorHex(cor)} onChange={(e) => setForm({ ...form, swatches: { ...form.swatches, [cor]: e.target.value } })} className={campo} />
                        <input aria-label={`Amostra ${cor}`} type="color" value={hexSeguro(form.swatches?.[cor] || colorHex(cor)).toLowerCase()} onChange={(e) => setForm({ ...form, swatches: { ...form.swatches, [cor]: e.target.value.toUpperCase() } })} className="h-11 w-11 border border-sand bg-white" />
                      </div>
                    ))}
                  </fieldset>
                )}
                <div className="flex flex-wrap gap-3">
                  <button className="btn-cta" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar produto'}</button>
                  <button type="button" className="btn-ghost" onClick={() => setEditando(null)}>Cancelar</button>
                </div>
              </form>
            )}


            {aba === 'categorias' && (
              <div className="mt-6 grid max-w-2xl gap-6">
                <form onSubmit={salvarCategoria} className="grid gap-3 border border-sand bg-white p-4">
                  <h2 className="font-serif text-2xl">{editandoCategoria ? 'Editar categoria' : 'Nova categoria'}</h2>
                  <label className="grid gap-1 text-sm font-semibold">Nome da categoria
                    <input required value={novaCategoriaNome} onChange={(e) => setNovaCategoriaNome(e.target.value)} className={campo} placeholder="Ex.: Camisolas, Shorts, Conjuntos" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="btn-cta" disabled={salvando}>
                      {salvando ? 'Salvando…' : editandoCategoria ? 'Salvar categoria' : 'Criar categoria'}
                    </button>
                    {editandoCategoria && (
                      <button type="button" className="btn-ghost" onClick={() => { setEditandoCategoria(null); setNovaCategoriaNome(''); }}>
                        Cancelar edição
                      </button>
                    )}
                  </div>
                </form>

                <div>
                  <h2 className="font-semibold">Categorias da loja</h2>
                  <p className="mt-1 text-sm text-ink/75">
                    A ordem no site é alfabética por enquanto. Ordenar manualmente precisa de uma
                    coluna nova no banco (SQL pronto em supabase/migrations, ainda não aplicado).
                  </p>
                  <ul className="mt-3 grid gap-2">
                    {catalogo.categories.map((cat) => {
                      const total = catalogo.products.filter((prod) => prod.category_id === cat.id).length;
                      return (
                        <li key={cat.id} className="flex flex-wrap items-center justify-between gap-3 border border-sand bg-white px-4 py-3">
                          <span>
                            <strong>{cat.name}</strong>
                            <span className="block text-sm text-ink/75">/categoria/{cat.slug} · {total} {total === 1 ? 'produto' : 'produtos'}</span>
                          </span>
                          <span className="flex flex-wrap gap-2">
                            <button type="button" className="btn-ghost px-4 py-2" onClick={() => { setEditandoCategoria(cat.id); setNovaCategoriaNome(cat.name); }}>
                              Editar
                            </button>
                            <Link to={`/categoria/${cat.slug}`} target="_blank" className="btn-ghost px-4 py-2">Ver na loja</Link>
                            <button
                              type="button"
                              className="btn-ghost px-4 py-2"
                              onClick={() => {
                                if (!window.confirm(`Excluir a categoria ${cat.name}? Só dá para excluir categoria sem produtos.`)) return;
                                api(`/api/admin/categorias/${cat.id}`, { method: 'DELETE' })
                                  .then(() => api('/api/admin/catalogo').then(setCatalogo))
                                  .then(() => setAviso('Categoria excluída.'))
                                  .catch((err) => setErro(err.message));
                              }}
                            >
                              Excluir
                            </button>
                          </span>
                        </li>
                      );
                    })}
                    {catalogo.categories.length === 0 && !carregandoAba && <li>Nenhuma categoria criada ainda.</li>}
                  </ul>
                </div>
              </div>
            )}

            {aba === 'promocoes' && (
              <div className="mt-6 grid max-w-2xl gap-4">
                <h2 className="font-serif text-2xl">Promoções, cupons e banner</h2>
                <div className="border border-sand bg-white p-4">
                  <p className="font-semibold">Ainda não dá para criar cupom nem banner por aqui.</p>
                  <p className="mt-2 text-ink/80">
                    O banco da loja ainda não tem tabela de cupons, banner da home nem preço antigo
                    riscado. Sem isso, um botão aqui seria enfeite e não funcionaria na compra.
                  </p>
                  <p className="mt-2 text-ink/80">
                    O SQL para criar essas estruturas ficou pronto em
                    {' '}<code>supabase/migrations/20261216_painel_melhorias.sql</code>, mas
                    {' '}<strong>não foi aplicado</strong> no Supabase. Depois de rodar esse SQL
                    (com a sua autorização), esta aba ganha: criar cupom com desconto e validade,
                    trocar o banner da home e preço promocional com o antigo riscado.
                  </p>
                  <p className="mt-2 text-ink/80">
                    Enquanto isso, promoção de verdade é baixar o preço do produto na aba Produtos —
                    a loja mostra o preço novo na hora.
                  </p>
                  <button type="button" className="btn-cta mt-4" onClick={() => setAba('produtos')}>
                    Ir para Produtos e baixar preço
                  </button>
                </div>
              </div>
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
                <label className="grid gap-1 text-sm font-semibold">Frete reserva em reais. Usado só se a cotação do Melhor Envio falhar. Em branco deixa sem esse recurso. 0 é frete grátis.
                  <input value={config.frete_reais ?? (config.frete_centavos ? (Number(config.frete_centavos) / 100).toFixed(2).replace('.', ',') : '')} onChange={(e) => setConfig({ ...config, frete_reais: e.target.value })} className={campo} placeholder="12,90" />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Frete grátis a partir de (reais). Em branco desliga. 0 deixa qualquer pedido com frete grátis.
                  <input value={config.gratis_reais ?? (config.free_shipping_min_cents !== undefined && config.free_shipping_min_cents !== '' ? (Number(config.free_shipping_min_cents) / 100).toFixed(2).replace('.', ',') : '')} onChange={(e) => setConfig({ ...config, gratis_reais: e.target.value })} className={campo} placeholder="150,00" />
                </label>
                <label className="grid gap-1 text-sm font-semibold">CEP de origem do envio
                  <input value={config.cep_origem || ''} onChange={(e) => setConfig({ ...config, cep_origem: e.target.value })} className={campo} inputMode="numeric" placeholder="00000-000" />
                </label>
                <fieldset className="grid gap-3 border border-sand p-3">
                  <legend className="px-1 text-sm font-semibold">Quem envia (Melhor Envio)</legend>
                  <p className="text-sm text-muted">Preencha quando for gerar etiqueta. O documento pode ficar vazio se a loja ainda não tiver CPF ou CNPJ. A variável STORE_SENDER_DOCUMENT também serve.</p>
                  {[
                    ['remetente_nome', 'Nome'],
                    ['remetente_telefone', 'Telefone'],
                    ['remetente_email', 'E-mail'],
                    ['remetente_documento', 'CPF ou CNPJ, se houver'],
                    ['remetente_endereco', 'Rua'],
                    ['remetente_numero', 'Número'],
                    ['remetente_complemento', 'Complemento'],
                    ['remetente_bairro', 'Bairro'],
                    ['remetente_cidade', 'Cidade'],
                    ['remetente_uf', 'UF'],
                  ].map(([key, rotulo]) => (
                    <label key={key} className="grid gap-1 text-sm font-semibold">{rotulo}
                      <input value={config[key] || ''} onChange={(e) => setConfig({ ...config, [key]: e.target.value })} className={campo} />
                    </label>
                  ))}
                </fieldset>
                <button className="btn-cta" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar dados da loja'}</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Dashboard({ pedidos, catalogo, irPara }) {
  const produtos = catalogo?.products || [];
  const estoqueDe = (prod) => (prod.product_variants || []).reduce(
    (sum, v) => sum + (v.active ? v.stock : 0), 0,
  );
  const ativos = produtos.filter((prod) => prod.active).length;
  const semEstoque = produtos.filter((prod) => prod.active && estoqueDe(prod) === 0).length;
  const aguardando = (pedidos || []).filter((ped) => ped.status === 'pendente').length;
  const pagos = (pedidos || []).filter((ped) => ped.status === 'pago').length;
  const cartoes = [
    ['Produtos à venda', ativos, 'produtos'],
    ['Sem estoque', semEstoque, 'produtos'],
    ['Pedidos aguardando pagamento', aguardando, 'pedidos'],
    ['Pedidos pagos para enviar', pagos, 'pedidos'],
  ];
  return (
    <section aria-label="Resumo da loja" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cartoes.map(([rotulo, valor, aba]) => (
        <button
          key={rotulo}
          type="button"
          onClick={() => irPara(aba)}
          className="border border-sand bg-white p-4 text-left transition hover:border-cta"
        >
          <span className="block font-serif text-3xl">{valor}</span>
          <span className="mt-1 block text-sm font-semibold text-ink/75">{rotulo}</span>
        </button>
      ))}
    </section>
  );
}

function filtrarProdutos(products, busca, categoriaId, status) {
  const termo = String(busca || '').trim().toLowerCase();
  return (products || []).filter((product) => {
    if (termo && !product.name.toLowerCase().includes(termo)) return false;
    if (categoriaId && String(product.category_id || '') !== String(categoriaId)) return false;
    const estoque = (product.product_variants || []).reduce(
      (sum, v) => sum + (v.active ? v.stock : 0), 0,
    );
    if (status === 'ativo' && !product.active) return false;
    if (status === 'pausado' && product.active) return false;
    if (status === 'sem-estoque' && estoque > 0) return false;
    if (status === 'com-estoque' && estoque === 0) return false;
    return true;
  });
}

function filtrarPedidos(pedidos, busca, status) {
  const termo = String(busca || '').trim().toLowerCase();
  return (Array.isArray(pedidos) ? pedidos : []).filter((pedido) => {
    if (status !== 'todos' && pedido.status !== status) return false;
    if (!termo) return true;
    const texto = [pedido.code, pedido.customer_name, pedido.customer_email, pedido.customer_phone]
      .filter(Boolean).join(' ').toLowerCase();
    return texto.includes(termo);
  });
}

function enderecoTexto(address) {
  if (!address || typeof address !== 'object') return '';
  const partes = [
    address.street && `${address.street}${address.number ? `, ${address.number}` : ''}`,
    address.complement,
    address.neighborhood,
    address.city && `${address.city}${address.state ? `/${address.state}` : ''}`,
    address.cep && `CEP ${address.cep}`,
  ].filter(Boolean);
  return partes.join(' · ');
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
    pesoKg: product.weight_kg ?? '',
    alturaCm: product.height_cm ?? '',
    larguraCm: product.width_cm ?? '',
    comprimentoCm: product.length_cm ?? '',
    composicao: product.composition || '',
    cuidados: product.care || '',
    medidas: product.measurements || '',
    coresHex: product.color_swatches || {},
  };
}

function medidaCampo(value) {
  if (value == null || value === '') return '';
  return String(value).replace('.', ',');
}

function idsCarrinho(pedido) {
  const lista = Array.isArray(pedido.melhor_envio_cart_ids) ? pedido.melhor_envio_cart_ids : [];
  if (lista.length) return lista.map(String);
  return pedido.melhor_envio_cart_id ? [String(pedido.melhor_envio_cart_id)] : [];
}

function coresDoForm(form) {
  const cores = [];
  for (const variant of form.variantes || []) {
    const cor = String(variant.atributos?.Cor || '').trim();
    if (cor && !cores.includes(cor)) cores.push(cor);
  }
  for (const img of form.imagens || []) {
    const cor = String(img.cor || '').trim();
    if (cor && !cores.includes(cor)) cores.push(cor);
  }
  return cores;
}

function reindexar(imagens) {
  return imagens.map((img, index) => ({ ...img, posicao: index }));
}

function hexSeguro(value) {
  return /^#[0-9A-Fa-f]{6}$/.test(value || '') ? value : '#8A8178';
}

function renomearCor(form, antiga, nova) {
  const swatches = { ...(form.swatches || {}) };
  if (antiga !== nova) {
    const hex = swatches[antiga];
    delete swatches[antiga];
    if (nova.trim()) swatches[nova] = hex || '';
  }
  return {
    ...form,
    swatches,
    variantes: form.variantes.map((variant) => (
      variant.atributos?.Cor === antiga
        ? { ...variant, atributos: { ...variant.atributos, Cor: nova } }
        : variant
    )),
    imagens: form.imagens.map((img) => (img.cor === antiga ? { ...img, cor: nova } : img)),
  };
}
