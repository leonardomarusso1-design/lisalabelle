import { useStore } from '../context/StoreContext';
import { moneyFromCents } from '../lib/format';

export default function AnnouncementBar() {
  const store = useStore();
  const gratis = store.freteGratisAPartirCentavos;
  const partes = [
    'Pagamento seguro com Pix e cartão pela InfinitePay',
    'Frete calculado pelo CEP',
    'Envio para todo o Brasil',
  ];
  if (gratis != null) partes.splice(1, 0, `Frete grátis a partir de ${moneyFromCents(gratis)}`);

  return (
    <div className="bg-ink text-cream">
      <p className="container-x py-2 text-center text-sm md:hidden">Pagamento seguro com Pix e cartão pela InfinitePay</p>
      <p className="container-x hidden py-2 text-center text-sm md:block">
        {partes.join(' · ')}
        {store.prazoEnvio ? ` · Prazo informado pela loja: ${store.prazoEnvio}` : ''}
      </p>
    </div>
  );
}
