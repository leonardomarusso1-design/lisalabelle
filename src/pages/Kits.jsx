import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon } from '../components/Icons';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { colorHex } from '../lib/colors';
import { getStock, money } from '../lib/format';
import { KIT, KIT_PRONTO } from '../config';

export default function Kits() {
  const { bySku, status } = useProducts();
  const { add, setOpen } = useCart();
  const p = bySku[KIT.sku];
  const [tams, setTams] = useState(KIT_PRONTO.cores.map(() => null));
  const [err, setErr] = useState('');
  const [added, setAdded] = useState(false);

  if (status === 'loading' || !p) return <div className="container-x py-12"><div className="skeleton aspect-[5/3] animate-shimmer" /></div>;

  const precoDe = KIT.qtd * p.preco;
  const off = Math.round((1 - KIT.preco / precoDe) * 100);

  const addKit = () => {
    if (tams.some((t) => !t)) return setErr('Escolha o tamanho de cada short.');
    const detalhe = KIT_PRONTO.cores.map((c, i) => `${c.rotulo} ${tams[i]}`).join(' · ');
    add({
      key: `kitpronto|${tams.join('|')}`, sku: KIT.sku, nome: KIT_PRONTO.nome, cor: KIT_PRONTO.cores[0].nome,
      tam: 'Kit', detalhe, kit: true, imagem: KIT_PRONTO.imagem, preco: KIT.preco, qty: 1, max: null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <>
      <Seo
        title={KIT_PRONTO.nome}
        description={`Kit com 3 shorts masculinos com bolso por ${money(KIT.preco)}. Escolha o kit pronto verde, preto e cinza ou monte o seu na Lisa La Belle.`}
        image={KIT_PRONTO.imagem}
        type="product"
      />
      <div className="container-x pb-28 pt-4 md:py-10 md:pb-10">
      <div className="grid-12 gap-y-8">
        <div className="col-span-12 lg:col-span-7">
          <div className="-mx-4 overflow-hidden bg-white sm:mx-0">
            <img src={KIT_PRONTO.imagem} alt={KIT_PRONTO.nome} className="w-full" width="1200" height="720" />
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <p className="font-semibold uppercase tracking-widest text-cta">Kit</p>
          <h1 className="mt-1 text-2xl md:text-3xl">{KIT_PRONTO.nome}</h1>
          <p className="mt-1 text-ink/70">{p.tecido} · com bolso</p>

          <p className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-lg text-ink/60 line-through">{money(precoDe)}</span>
            <span className="font-serif text-3xl font-semibold">{money(KIT.preco)}</span>
            <span className="bg-cta px-2 py-1 font-semibold text-cream">{off}% OFF</span>
          </p>
          <p className="mt-1 text-ink/80">Short avulso: {money(p.preco)}. No kit: {money(KIT.preco / KIT.qtd)} cada.</p>

          <div className="mt-6 space-y-4">
            {KIT_PRONTO.cores.map((c, i) => (
              <div key={c.nome}>
                <p className="flex items-center gap-2 font-semibold">
                  <span className="inline-block h-6 w-6 rounded-full border border-ink/20" style={{ backgroundColor: colorHex(c.nome) }} />
                  Short {c.rotulo} · <span className="font-normal">tamanho</span>
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label={`Tamanho do short ${c.rotulo}`}>
                  {p.tamanhos.map((t) => {
                    const out = getStock(p, c.nome, t) === 0;
                    return (
                      <button key={t} role="radio" aria-checked={tams[i] === t} disabled={out}
                        onClick={() => { setTams((a) => a.map((x, j) => (j === i ? t : x))); setErr(''); }}
                        className={`min-h-[48px] border font-semibold ${out ? 'cursor-not-allowed border-sand text-ink/40 line-through' : tams[i] === t ? 'border-ink bg-ink text-cream' : 'border-ink/30 hover:border-ink'}`}>
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {err && <p role="alert" className="mt-3 font-semibold text-cta">{err}</p>}

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream p-3 md:static md:z-auto md:mt-6 md:border-0 md:bg-transparent md:p-0">
            <button onClick={addKit} className="btn-cta w-full">
              {added ? <><CheckIcon width={20} height={20} /> Kit adicionado</> : `Adicionar kit à sacola · ${money(KIT.preco)}`}
            </button>
            {added && <button onClick={() => setOpen(true)} className="mt-2 w-full py-2 font-semibold underline underline-offset-2 md:text-left">Ver sacola</button>}
          </div>

          <div className="mt-8 border-t border-sand pt-6">
            <p className="font-semibold">Quer outras cores?</p>
            <p className="text-ink/80">Escolha cor e tamanho de cada um dos 3 shorts, pelo mesmo preço do kit.</p>
            <Link to="/kits/montar" className="btn-ghost mt-3 w-full md:w-auto">Montar meu kit</Link>
          </div>
        </div>
      </div>
      </div>
      <TrustBar />
    </>
  );
}
