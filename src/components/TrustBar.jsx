import { LockIcon, PixIcon, TruckIcon, RefreshIcon } from './Icons';

const ITENS = [
  { Icon: PixIcon, titulo: 'Pix e cartão', texto: 'No checkout da InfinitePay' },
  { Icon: LockIcon, titulo: 'Compra segura', texto: 'A loja não guarda o cartão' },
  { Icon: RefreshIcon, titulo: 'Troca em até 7 dias', texto: 'Pelo Código de Defesa do Consumidor' },
  { Icon: TruckIcon, titulo: 'Envio para todo o Brasil', texto: 'Frete calculado pelo CEP' },
];

export default function TrustBar({ className = '' }) {
  return (
    <section aria-label="Pagamento e entrega" className={`border-y border-sand bg-white ${className}`}>
      <div className="container-x grid grid-cols-1 gap-5 py-8 sm:grid-cols-2 lg:grid-cols-4">
        {ITENS.map(({ Icon, titulo, texto }) => (
          <div key={titulo} className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-sand text-cta">
              <Icon width={22} height={22} />
            </span>
            <span>
              <span className="block font-semibold leading-tight">{titulo}</span>
              <span className="block text-muted">{texto}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
