import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import Faq from '../components/Faq';

const LINKS = [
  ['/trocas', 'Trocas e devoluções', 'Desistência em 7 dias depois do recebimento.'],
  ['/frete', 'Frete e prazo', 'O que a loja já publicou sobre envio.'],
  ['/privacidade', 'Privacidade', 'Quais dados o pedido usa.'],
  ['/contato', 'Contato', 'Os canais que já estão publicados.'],
];

export default function Suporte() {
  return (
    <>
      <Seo title="Ajuda" description="Trocas, frete, privacidade e contato da Lisa La Belle." />
      <div className="container-x py-10 md:py-14">
        <h1 className="font-serif text-3xl md:text-4xl">Ajuda</h1>
        <p className="mt-3 max-w-2xl text-ink/80">Informações da compra. O que ainda não foi configurado aparece como não publicado, sem número ou prazo inventado.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {LINKS.map(([to, titulo, texto]) => (
            <Link key={to} to={to} className="border border-sand bg-white p-5 hover:border-cta">
              <h2 className="font-semibold">{titulo}</h2>
              <p className="mt-2 text-sm text-ink/75">{texto}</p>
            </Link>
          ))}
        </div>
        <div className="mt-12 max-w-3xl">
          <Faq />
        </div>
      </div>
    </>
  );
}
