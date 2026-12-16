import { LockIcon, PixIcon, TruckIcon, RefreshIcon } from './Icons';

const ITENS = [
  { Icon: PixIcon, titulo: 'Pix e cartão pela InfinitePay', texto: 'Pagamento no checkout seguro' },
  { Icon: LockIcon, titulo: 'A loja não guarda o cartão', texto: 'O número fica na InfinitePay' },
  { Icon: RefreshIcon, titulo: 'Troca ou desistência em até 7 dias', texto: 'Depois do recebimento' },
  { Icon: TruckIcon, titulo: 'Frete calculado pelo CEP', texto: 'Envio para todo o Brasil' },
];

export default function TrustBar({ className = '' }) {
  return (
    <section aria-label="Pagamento e entrega" className={`border-y border-sand bg-white ${className}`}>
      <div className="container-x grid grid-cols-1 gap-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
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
