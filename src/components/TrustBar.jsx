import { LockIcon, PixIcon, CardIcon, TruckIcon, RefreshIcon } from './Icons';

const ITENS = [
  { Icon: LockIcon, titulo: 'Pagamento seguro', texto: 'Checkout da InfinitePay' },
  { Icon: PixIcon, titulo: 'Pix', texto: 'Na página de pagamento' },
  { Icon: CardIcon, titulo: 'Cartão', texto: 'Na página de pagamento' },
  { Icon: TruckIcon, titulo: 'Entrega', texto: 'Prazo e valor na página de frete' },
  { Icon: RefreshIcon, titulo: 'Desistência', texto: '7 dias após o recebimento' },
];

export default function TrustBar({ className = '' }) {
  return (
    <section aria-label="Pagamento e entrega" className={`border-y border-sand bg-cream ${className}`}>
      <div className="container-x grid grid-cols-2 gap-x-4 gap-y-5 py-6 sm:grid-cols-3 md:py-8 lg:grid-cols-5">
        {ITENS.map(({ Icon, titulo, texto }) => (
          <div key={titulo} className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-sand bg-white text-cta">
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
