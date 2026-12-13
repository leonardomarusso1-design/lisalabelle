import { Link } from 'react-router-dom';
import { InstagramIcon, LockIcon } from './Icons';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const store = useStore();
  const wa = store.whatsapp ? `https://wa.me/${store.whatsapp}` : '';

  return (
    <footer className="mt-10 bg-ink text-cream md:mt-14">
      <div className="border-b border-cream/15">
        <div className="container-x flex flex-wrap items-center justify-center gap-3 py-5 text-sm text-cream/85 md:justify-between">
          <span className="flex items-center gap-2 font-semibold"><LockIcon width={18} height={18} /> Pagamento seguro pela InfinitePay</span>
          <span>Pix e cartão, no checkout da InfinitePay</span>
        </div>
      </div>

      <div className="container-x grid gap-8 py-12 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img src="/logo-lb.png" alt="" width="56" height="56" className="h-14 w-14" />
            <span className="font-serif text-2xl font-bold">Lisa La Belle</span>
          </div>
          <p className="mt-3 max-w-sm text-cream/80">Short tactel masculino, com as cores e os tamanhos que estão em estoque.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="btn-cta border border-cta bg-transparent hover:bg-cream hover:text-ink">
                WhatsApp
              </a>
            )}
            {store.instagram && (
              <a href={store.instagram} target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center gap-2 border border-cream/30 px-4 text-cream hover:border-cream">
                <InstagramIcon /> Instagram
              </a>
            )}
          </div>
        </div>

        <div>
          <p className="text-lg font-semibold">Loja</p>
          <ul className="mt-3 space-y-2.5 text-sm text-cream/80">
            <li><Link className="hover:text-cream" to="/produtos">Peças à venda</Link></li>
            <li><Link className="hover:text-cream" to="/suporte">Ajuda</Link></li>
            <li><Link className="hover:text-cream" to="/contato">Contato</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-lg font-semibold">Políticas</p>
          <ul className="mt-3 space-y-2.5 text-sm text-cream/80">
            <li><Link className="hover:text-cream" to="/trocas">Trocas e devoluções</Link></li>
            <li><Link className="hover:text-cream" to="/frete">Frete e prazo</Link></li>
            <li><Link className="hover:text-cream" to="/privacidade">Privacidade</Link></li>
          </ul>
          <div className="mt-4 space-y-1 text-sm text-cream/70">
            {store.razaoSocial && <p>{store.razaoSocial}</p>}
            {store.cnpj && <p>CNPJ {store.cnpj}</p>}
            {store.endereco && <p>{store.endereco}</p>}
            {store.email && <p>{store.email}</p>}
          </div>
        </div>
      </div>
      <div className="border-t border-cream/15 py-6 text-center text-sm text-cream/70">
        © {new Date().getFullYear()} Lisa La Belle
      </div>
    </footer>
  );
}
