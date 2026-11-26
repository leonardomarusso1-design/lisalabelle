import { useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import { WHATSAPP_NUMBER, INSTAGRAM_URL } from '../config';
import { ArrowIcon, TruckIcon, RefreshIcon, LockIcon, PixIcon } from '../components/Icons';

export default function Suporte() {
  const [openFaq, setOpenFaq] = useState(null);
  const wa = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : (INSTAGRAM_URL || '#');

  const faqs = [
    {
      q: 'Qual é o prazo de entrega para a minha cidade?',
      a: 'O prazo varia de acordo com a sua região e a modalidade escolhida no carrinho (PAC ou Sedex). Para a região Sudeste, as entregas costumam ocorrer entre 2 a 5 dias úteis. Para as demais regiões do Brasil, o prazo médio é de 5 a 9 dias úteis. Assim que o pedido é despachado, enviamos o código de rastreamento diretamente para o seu WhatsApp.',
    },
    {
      q: 'Como funciona a política de trocas e devoluções?',
      a: 'Conforme o Código de Defesa do Consumidor, você tem até 7 (sete) dias corridos a partir da data de recebimento do pacote para solicitar a troca ou devolução sem nenhum custo. A primeira troca é 100% grátis! A peça deve estar com a etiqueta fixada, sem odores ou marcas de uso e acompanhada da embalagem original.',
    },
    {
      q: 'Quais são as formas de pagamento aceitas?',
      a: 'Aceitamos Pix (com aprovação imediata e 5% de desconto especial na loja), cartão de crédito em até 6x sem juros e boleto bancário. Todas as transações são protegidas por criptografia de ponta a ponta.',
    },
    {
      q: 'Como sei qual tamanho comprar?',
      a: 'Disponibilizamos uma Tabela de Medidas completa na página de cada produto. Nossos tecidos contam com elastano de alta qualidade (Ribana, Suplex e Viscolycra), oferecendo excelente caimento do P ao GG. Em caso de dúvida entre dois tamanhos, recomendamos escolher o tamanho maior para um caimento mais despojado.',
    },
    {
      q: 'Como acompanho o status do meu pedido?',
      a: 'Todos os pedidos recebem atualizações em tempo real pelo WhatsApp cadastrado na compra. Você também pode solicitar o status a qualquer momento para nossa equipe pelo canal de atendimento.',
    },
  ];

  return (
    <>
      <Seo
        title="Central de Ajuda & Suporte | Lisa La Belle"
        description="Tire dúvidas sobre entregas, trocas e devoluções em até 7 dias, formas de pagamento e atendimento ao cliente da Lisa La Belle."
      />
      <div className="container-x py-10 md:py-14">
        <nav aria-label="Trilha" className="mb-5 text-sm text-ink/70">
          <Link to="/" className="hover:text-cta">Início</Link> <span aria-hidden="true">/</span> Central de Ajuda & Suporte
        </nav>

        <div className="max-w-3xl">
          <span className="rounded bg-cta/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cta">Atendimento ao Cliente</span>
          <h1 className="mt-3 font-serif text-3xl font-bold md:text-4xl text-ink">Como podemos te ajudar?</h1>
          <p className="mt-2 text-base text-ink/80 leading-relaxed">
            Aqui você encontra todas as respostas sobre seus pedidos, entregas, tamanhos e garantias de compra na Lisa La Belle.
          </p>
        </div>

        {/* 3 PILARES DE SUPORTE */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded border border-sand bg-white p-6 shadow-sm">
            <RefreshIcon width={32} height={32} className="text-cta" />
            <h2 className="mt-4 font-bold text-base text-ink">1ª Troca Grátis</h2>
            <p className="mt-2 text-xs text-ink/75 leading-relaxed">
              Não serviu ou prefere outra cor? Você tem 7 dias para trocar sem nenhum custo de frete.
            </p>
          </div>

          <div className="rounded border border-sand bg-white p-6 shadow-sm">
            <TruckIcon width={32} height={32} className="text-cta" />
            <h2 className="mt-4 font-bold text-base text-ink">Envio com Rastreio</h2>
            <p className="mt-2 text-xs text-ink/75 leading-relaxed">
              Despachamos em até 24h úteis para todo o Brasil. Você acompanha cada etapa até a sua casa.
            </p>
          </div>

          <div className="rounded border border-sand bg-white p-6 shadow-sm">
            <LockIcon width={32} height={32} className="text-cta" />
            <h2 className="mt-4 font-bold text-base text-ink">Compra 100% Segura</h2>
            <p className="mt-2 text-xs text-ink/75 leading-relaxed">
              Ambiente protegido com certificado SSL. Seus dados e pagamentos estão completamente seguros.
            </p>
          </div>
        </div>

        {/* FAQ ACCORDION */}
        <section className="mt-12 max-w-3xl">
          <h2 className="font-serif text-2xl font-bold text-ink">Perguntas Frequentes</h2>
          <div className="mt-5 divide-y divide-sand border-y border-sand">
            {faqs.map((f, i) => (
              <div key={i} className="py-4">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between text-left font-semibold text-base text-ink hover:text-cta"
                >
                  <span>{f.q}</span>
                  <span className="text-xl font-bold text-cta ml-3">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && (
                  <p className="mt-3 text-sm text-ink/80 leading-relaxed pr-6 bg-sand/20 p-3.5 rounded">
                    {f.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* FALE CONOSCO BOX */}
        <div className="mt-12 rounded border border-sand bg-ink p-8 text-cream max-w-3xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-serif text-2xl font-bold">Ainda com alguma dúvida?</h3>
              <p className="mt-1 text-sm text-cream/80">Nosso time de consultoras está online no WhatsApp para te ajudar agora.</p>
            </div>
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="btn-cta shrink-0 bg-[#25D366] text-white hover:bg-[#1EBE5D] border-0"
            >
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </div>
      <TrustBar />
    </>
  );
}
