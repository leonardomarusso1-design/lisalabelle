import { BoletoIcon, CardIcon, LockIcon, PixIcon, RefreshIcon, TruckIcon } from './Icons';

const ITENS = [
  { Icon: PixIcon, titulo: 'Pix', texto: 'Pagamento na hora' },
  { Icon: CardIcon, titulo: 'Cartões', texto: 'Crédito e débito' },
  { Icon: BoletoIcon, titulo: 'Boleto', texto: 'Para quem prefere' },
  { Icon: LockIcon, titulo: 'Compra segura', texto: 'Seus dados protegidos' },
  { Icon: TruckIcon, titulo: 'Envio rápido', texto: 'Receba em casa' },
  { Icon: RefreshIcon, titulo: 'Trocas', texto: 'Conforme nossa política' },
];

export default function TrustBar({ className = '' }) {
  return (
    <section aria-label="Formas de pagamento e benefícios" className={`border-y border-sand bg-cream ${className}`}>
      <div className="container-x grid grid-cols-2 gap-x-4 gap-y-5 py-6 md:grid-cols-3 md:py-8 lg:grid-cols-6">
        {ITENS.map(({ Icon, titulo, texto }) => (
          <div key={titulo} className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-sand bg-white text-cta transition-transform duration-300 hover:-translate-y-0.5">
              <Icon width={22} height={22} />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold leading-tight">{titulo}</span>
              <span className="block text-ink/70 leading-tight">{texto}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
