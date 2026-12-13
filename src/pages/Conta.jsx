import { Link } from 'react-router-dom';
import Seo from '../components/Seo';

export default function Conta() {
  return (
    <>
      <Seo title="Pedidos" description="A Lisa La Belle não tem cadastro de cliente. O pedido fica na página aberta depois do pagamento." />
      <div className="container-x max-w-2xl py-10 md:py-14">
        <h1 className="font-serif text-3xl">Seus pedidos</h1>
        <p className="mt-4 text-ink/80">Não há login de cliente. Depois do pagamento, a página do pedido mostra o código e a situação. Guarde esse endereço.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/produtos" className="btn-cta">Ver peças</Link>
          <Link to="/contato" className="btn-ghost">Contato</Link>
        </div>
      </div>
    </>
  );
}
