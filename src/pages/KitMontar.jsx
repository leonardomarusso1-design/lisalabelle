import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { CheckIcon } from '../components/Icons';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { colorHex } from '../lib/colors';
import { getStock, money } from '../lib/format';
import { KIT } from '../config';

const LIGHT = ['Branco', 'Cru', 'Bege', 'Nude', 'Azul Bebe', 'Rosa', 'Verde Florescente'];

export default function KitMontar() {
  const { bySku, status } = useProducts();
  const { add, setOpen } = useCart();
  const p = bySku[KIT.sku];
  const [slots, setSlots] = useState([]);
  const [err, setErr] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!p) return;
    const cores = p.cores.filter((c) => p.tamanhos.some((t) => getStock(p, c, t) > 0));
    setSlots(Array.from({ length: KIT.qtd }, (_, i) => ({ cor: cores[i % cores.length], tam: null })));
  }, [p]);

  if (status === 'loading' || !p || !slots.length) return <div className="container-x py-12"><div className="skeleton aspect-[16/9] animate-shimmer" /></div>;

  const precoDe = KIT.qtd * p.preco;
  const off = Math.round((1 - KIT.preco / precoDe) * 100);
  const set = (i, patch) => { setSlots((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x))); setErr(''); };
  const pickColor = (i, cor) => set(i, { cor, tam: getStock(p, cor, slots[i].tam) === 0 ? null : slots[i].tam });

  const addKit = () => {
    if (slots.some((s) => !s.tam)) return setErr('Escolha o tamanho de cada short.');
    for (const s of slots) {
      const n = slots.filter((x) => x.cor === s.cor && x.tam === s.tam).length;
      if (n > getStock(p, s.cor, s.tam)) return setErr(`Só temos ${getStock(p, s.cor, s.tam)} un. de ${s.cor} ${s.tam}.`);
    }
    const detalhe = slots.map((s) => `${s.cor} ${s.tam}`).join(' · ');
    add({ key: `kit|${slots.map((s) => `${s.cor}-${s.tam}`).join('|')}`, sku: KIT.sku, nome: KIT.nome, cor: slots[0].cor, tam: 'Kit', detalhe, kit: true, preco: KIT.preco, qty: 1, max: null });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <>
      <Seo
        title="Monte seu kit de 3 shorts"
        description={`Escolha cor e tamanho de cada um dos 3 shorts e pague ${money(KIT.preco)}. Monte seu kit na Lisa La Belle.`}
        image="/fotos/kits/kit-verde-preto-cinza.webp"
        type="product"
      />
      <div className="container-x pb-28 pt-4 md:py-10 md:pb-10">
      <div className="grid-12 gap-y-8">
        <div className="col-span-12 lg:col-span-6">
          <div className="grid grid-cols-3 gap-2">
            {slots.map((s, i) => (
              <div key={i} className="aspect-[3/4] overflow-hidden bg-sand">
                <ProductImage product={p} color={s.cor} />
              </div>
            ))}
          </div>
          <p className="mt-2 text-ink/70">As fotos mudam conforme as cores que você escolhe.</p>
        </div>

        <div className="col-span-12 lg:col-span-6">
          <Link to="/kits" className="font-semibold uppercase tracking-widest text-cta hover:text-ink">‹ Kits</Link>
          <h1 className="mt-1 text-2xl md:text-3xl">Monte seu kit de 3 shorts</h1>
          <p className="mt-1 text-ink/70">{p.tecido} · Código {p.sku}</p>

          <p className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-lg text-ink/60 line-through">{money(precoDe)}</span>
            <span className="font-serif text-3xl font-semibold">{money(KIT.preco)}</span>
            <span className="bg-cta px-2 py-1 font-semibold text-cream">{off}% OFF</span>
          </p>
          <p className="mt-1 text-ink/80">Short avulso: {money(p.preco)}. No kit: {money(KIT.preco / KIT.qtd)} cada.</p>

          <div className="mt-6 space-y-6">
            {slots.map((s, i) => (
              <fieldset key={i} className="border border-sand p-4">
                <legend className="px-2 font-semibold">Short {i + 1} · <span className="font-normal">{s.cor}</span></legend>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Cor do short ${i + 1}`}>
                  {p.cores.map((c) => {
                    const out = p.tamanhos.every((t) => getStock(p, c, t) === 0);
                    return (
                      <button key={c} role="radio" aria-checked={s.cor === c} aria-label={c} title={c} disabled={out} onClick={() => pickColor(i, c)}
                        className={`relative h-11 w-11 rounded-full border border-ink/20 ${s.cor === c ? 'ring-2 ring-cta ring-offset-2 ring-offset-cream' : ''} ${out ? 'opacity-30' : ''}`}
                        style={{ backgroundColor: colorHex(c) }}>
                        {s.cor === c && <CheckIcon className={`absolute inset-0 m-auto ${LIGHT.includes(c) ? 'text-ink' : 'text-cream'}`} width={20} height={20} />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2" role="radiogroup" aria-label={`Tamanho do short ${i + 1}`}>
                  {p.tamanhos.map((t) => {
                    const out = getStock(p, s.cor, t) === 0;
                    return (
                      <button key={t} role="radio" aria-checked={s.tam === t} disabled={out} onClick={() => set(i, { tam: t })}
                        className={`min-h-[44px] border font-semibold ${out ? 'cursor-not-allowed border-sand text-ink/40 line-through' : s.tam === t ? 'border-ink bg-ink text-cream' : 'border-ink/30 hover:border-ink'}`}>
                        {t}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
          {err && <p role="alert" className="mt-3 font-semibold text-cta">{err}</p>}

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream p-3 md:static md:z-auto md:mt-6 md:border-0 md:bg-transparent md:p-0">
            <button onClick={addKit} className="btn-cta w-full">
              {added ? <><CheckIcon width={20} height={20} /> Kit adicionado</> : `Adicionar kit à sacola · ${money(KIT.preco)}`}
            </button>
            {added && <button onClick={() => setOpen(true)} className="mt-2 w-full py-2 font-semibold underline underline-offset-2 md:text-left">Ver sacola</button>}
          </div>
        </div>
      </div>
      </div>
      <TrustBar />
    </>
  );
}
