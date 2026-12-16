import { Link } from 'react-router-dom';
import { InstagramIcon, PixIcon } from './Icons';
import { COLECOES } from '../lib/colecoes';
import { useStore } from '../context/StoreContext';

function Marca({ children, label }) {
  return (
    <span className="inline-flex h-8 items-center rounded border border-cream/30 px-2 text-xs font-semibold tracking-wide" aria-label={label}>
      {children}
    </span>
  );
}

export default function Footer() {
  const store = useStore();
  const wa = store.whatsapp ? `https://wa.me/${store.whatsapp}` : '';
  const resumo = 'Da coragem, ao estilo! Casual & essencial — camisolas, conjuntos e shorts com estoque real.';

  return (
    <footer className="mt-16 bg-ink pb-20 text-cream md:pb-0">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3">
            <img src="/logo-lb.png" alt="" width="512" height="512" className="h-14 w-14 object-contain" />
            <span className="font-serif text-2xl font-bold">Lisa La Belle</span>
          </div>
          <p className="mt-4 max-w-xs text-cream/90">{resumo}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center border border-cream/40 px-4 font-semibold">
                WhatsApp
              </a>
            )}
            {store.instagram && (
              <a href={store.instagram} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 border border-cream/40 px-4 font-semibold">
                <InstagramIcon /> @lisalabelleofc
              </a>
            )}
          </div>
        </div>

        <div>
          <p className="font-semibold">Loja</p>
          <ul className="mt-3 space-y-2">
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/">Início</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/produtos">Todas as peças</Link></li>
            {COLECOES.map((colecao) => (
              <li key={colecao.slug}><Link className="inline-flex min-h-11 items-center hover:underline" to={`/categoria/${colecao.slug}`}>{colecao.nome}</Link></li>
            ))}
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/suporte">Ajuda</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold">Institucional</p>
          <ul className="mt-3 space-y-2">
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/contato">Contato</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/frete">Frete</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/trocas">Trocas</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/privacidade">Privacidade</Link></li>
            <li><Link className="inline-flex min-h-11 items-center hover:underline" to="/termos">Termos de uso</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold">Pagamento</p>
          <p className="mt-3 text-cream/90">Pix, Visa, Mastercard e Elo no checkout da InfinitePay. A loja não guarda o cartão.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Marca label="Pix"><PixIcon width={16} height={16} /> Pix</Marca>
            <Marca label="Visa">VISA</Marca>
            <Marca label="Mastercard">
              <span className="mr-1 inline-block h-3 w-3 rounded-full bg-[#EB001B]" />
              <span className="-ml-2 inline-block h-3 w-3 rounded-full bg-[#F79E1B]" />
            </Marca>
            <Marca label="Elo">elo</Marca>
          </div>
          <div className="mt-6 space-y-1 text-cream/90">
            {store.razaoSocial && <p>{store.razaoSocial}</p>}
            {store.cnpj && <p>CNPJ {store.cnpj}</p>}
            {store.endereco && <p>{store.endereco}</p>}
            {store.email && <p>{store.email}</p>}
          </div>
        </div>
      </div>
      <div className="border-t border-cream/15 py-6 text-center text-sm">
        © {new Date().getFullYear()} Lisa La Belle
      </div>
    </footer>
  );
}
