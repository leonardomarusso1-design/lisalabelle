import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import TrustBar from '../components/TrustBar';
import { ArrowIcon, LockIcon, UserIcon } from '../components/Icons';
import { INSTAGRAM_URL, WHATSAPP_NUMBER } from '../config';

export default function Conta() {
  const contato = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : (INSTAGRAM_URL || '#');

  return (
    <>
      <Seo
        title="Minha conta"
        description="Área do cliente Lisa La Belle. Acesse sua sacola e fale com a nossa equipe."
      />
      <div className="container-x py-10 md:py-14">
        <nav aria-label="Trilha" className="mb-5 text-ink/70">
          <Link to="/" className="hover:text-cta">Início</Link> <span aria-hidden="true">/</span> Minha conta
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div className="border border-sand bg-white/60 p-6 md:p-10">
            <span className="flex h-14 w-14 items-center justify-center bg-cta/10 text-cta"><UserIcon width={30} height={30} /></span>
            <h1 className="mt-4 text-2xl md:text-3xl">Minha conta</h1>
            <p className="mt-3 max-w-lg text-ink/80">
              O login e o histórico de pedidos serão ativados quando o checkout for conectado.
              Por enquanto, sua sacola fica salva neste aparelho e você pode concluir a compra pelo nosso canal de atendimento.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a href={contato} target="_blank" rel="noreferrer" className="btn-cta">Falar com atendimento <ArrowIcon width={20} height={20} /></a>
              <Link to="/produtos" className="btn-ghost">Ver peças</Link>
            </div>
          </div>

          <div className="border border-sand p-6 md:p-8">
            <h2 className="text-xl">Sua sacola</h2>
            <p className="mt-2 text-ink/80">Os itens adicionados ficam salvos aqui mesmo no seu navegador.</p>
            <button onClick={() => document.querySelector('button[aria-label^="Abrir sacola"]')?.click()} className="btn-ghost mt-5 w-full">
              Abrir sacola <ArrowIcon width={20} height={20} />
            </button>
            <p className="mt-5 flex items-center gap-2 text-ink/70"><LockIcon width={18} height={18} className="text-cta" /> Seus dados não são compartilhados.</p>
          </div>
        </div>
      </div>
      <TrustBar />
    </>
  );
}
