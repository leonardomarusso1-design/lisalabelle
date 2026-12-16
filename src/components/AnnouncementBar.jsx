import { useStore } from '../context/StoreContext';
import { moneyFromCents } from '../lib/format';

export default function AnnouncementBar() {
  const store = useStore();
  const gratis = store.freteGratisAPartirCentavos;
  const partes = ['Pagamento seguro com Pix e cartão pela InfinitePay'];
  if (gratis != null) partes.push(`Frete grátis a partir de ${moneyFromCents(gratis)}`);
  partes.push('Envio para todo o Brasil');

  return (
    <div className="bg-ink text-cream">
      <p className="container-x py-2 text-center text-sm leading-snug">
        {partes.join(' · ')}
      </p>
    </div>
  );
}
