import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { moneyFromCents } from '../lib/format';

export function PedidoRetorno() {
  const [params] = useSearchParams();
  const code = params.get('order_nsu') || sessionStorage.getItem('llb_pedido') || '';
  return (
    <PedidoView
      code={code}
      slug={params.get('slug') || ''}
      transaction={params.get('transaction_nsu') || ''}
      capture={params.get('capture_method') || ''}
      receipt={params.get('receipt_url') || ''}
    />
  );
}

export default function Pedido() {
  const { code } = useParams();
  return <PedidoView code={code} />;
}

function PedidoView({ code, slug = '', transaction = '', capture = '', receipt = '' }) {
  const [pedido, setPedido] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!code) {
      setErro('Não encontramos o código deste pedido.');
      return;
    }
    let alive = true;
    const load = async () => {
      try {
        if (slug && transaction) {
          const res = await fetch('/api/pedidos/confirmar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              order_nsu: code,
              slug,
              transaction_nsu: transaction,
              capture_method: capture,
              receipt_url: receipt,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!alive) return;
          if (res.ok) setPedido(data);
          else setErro(data.erro || 'Ainda não foi possível confirmar o pagamento.');
          return;
        }
        const res = await fetch(`/api/pedidos/${code}`);
        const data = await res.json().catch(() => ({}));
        if (!alive) return;
        if (res.ok) setPedido(data);
        else setErro(data.erro || 'Pedido não encontrado.');
      } catch {
        if (alive) setErro('Não foi possível consultar o pedido.');
      }
    };
    load();
    return () => { alive = false; };
  }, [code, slug, transaction, capture, receipt]);

  return (
    <>
      <Seo title={code ? `Pedido ${code}` : 'Pedido'} description="Acompanhe a confirmação do pagamento." />
      <div className="container-x max-w-2xl py-10 md:py-14">
        <h1 className="font-serif text-3xl">Seu pedido</h1>
        {erro && <p className="mt-4 text-cta" role="alert">{erro}</p>}
        {!pedido && !erro && <p className="mt-4 text-muted">Consultando o pagamento…</p>}
        {pedido && (
          <div className="mt-6 border border-sand bg-white p-5">
            <p className="text-sm text-muted">Código</p>
            <p className="font-semibold">{pedido.code}</p>
            <p className="mt-4 text-sm text-muted">Situação</p>
            <p className="text-xl font-semibold">{pedido.statusLabel}</p>
            {pedido.aviso && <p className="mt-3 text-sm text-ink/80">{pedido.aviso}</p>}
            <ul className="mt-5 space-y-2 border-t border-sand pt-4 text-sm">
              {pedido.itens.map((item, index) => (
                <li key={index}>{item.quantidade}× {item.nome}</li>
              ))}
            </ul>
            <p className="mt-4 text-lg font-bold">Total {moneyFromCents(pedido.totalCentavos)}</p>
            <p className="mt-1 text-muted">
              Frete {pedido.freteCentavos ? moneyFromCents(pedido.freteCentavos) : 'grátis'}
              {pedido.freteServico ? ` · ${[pedido.freteTransportadora, pedido.freteServico].filter(Boolean).join(' ')}` : ''}
              {Number.isInteger(pedido.freteDias) ? ` · ${pedido.freteDias} dias úteis` : ''}
            </p>
            {pedido.status === 'pendente' && (
              <p className="mt-3 text-sm text-ink/75">O pagamento ainda não consta como aprovado. Se você acabou de pagar, aguarde um instante e atualize esta página.</p>
            )}
            {pedido.recibo && (
              <a href={pedido.recibo} target="_blank" rel="noreferrer" className="mt-4 inline-flex font-semibold text-cta underline">Ver comprovante</a>
            )}
          </div>
        )}
        <Link to="/" className="btn-ghost mt-6">Voltar à loja</Link>
      </div>
    </>
  );
}
