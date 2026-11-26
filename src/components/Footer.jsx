import { Link } from 'react-router-dom';
import { InstagramIcon, LockIcon, PixIcon, CardIcon, BoletoIcon, TruckIcon } from './Icons';
import { INSTAGRAM_URL, WHATSAPP_NUMBER } from '../config';

const PAGAMENTOS = [
  { Icon: PixIcon, label: 'Pix' },
  { Icon: CardIcon, label: 'Cartão de crédito e débito' },
  { Icon: BoletoIcon, label: 'Boleto' },
];

export default function Footer() {
  const wa = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : (INSTAGRAM_URL || '#');
  const ig = INSTAGRAM_URL || '#';
  return (
    <footer className="mt-10 bg-ink text-cream md:mt-14">
      {/* Faixa de pagamento e envio */}
      <div className="border-b border-cream/15">
        <div className="container-x flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-5 text-cream/85 md:justify-between">
          <span className="flex items-center gap-2 font-semibold uppercase tracking-wider"><LockIcon width={18} height={18} /> Ambiente seguro</span>
          <div className="flex items-center gap-5">
            {PAGAMENTOS.map(({ Icon, label }) => (
              <span key={label} className="flex items-center gap-1.5 transition-colors hover:text-cream" title={label} aria-label={label}>
                <Icon width={22} height={22} />
              </span>
            ))}
            <span className="flex items-center gap-1.5 transition-colors hover:text-cream" title="Envio para todo o Brasil" aria-label="Envio para todo o Brasil">
              <TruckIcon width={22} height={22} />
            </span>
          </div>
        </div>
      </div>

      <div className="container-x grid-12 gap-y-8 py-12">
        <div className="col-span-12 lg:col-span-4">
          <div className="flex items-center gap-3">
            <img src="/logo-lb.png" alt="Lisa La Belle" width="56" height="56" className="h-14 w-14" />
            <span className="font-serif text-2xl font-bold tracking-tight">Lisa La Belle</span>
          </div>
          <p className="mt-3 max-w-sm text-cream/80">
            Vestuário feminino e masculino de fabricação própria: conjuntos, shorts, croppeds, vestidos e camisetas em tecidos premium, do P ao GG.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={wa} target="_blank" rel="noreferrer" className="btn-cta inline-flex border border-cta bg-transparent hover:bg-cream hover:text-ink">
              Fale no WhatsApp
            </a>
            <a href={ig} target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center gap-2 border border-cream/30 px-4 py-2 text-cream hover:border-cream" aria-label="Instagram da loja">
              <InstagramIcon /> Instagram
            </a>
          </div>
        </div>

        <div className="col-span-6 sm:col-span-4 lg:col-span-2">
          <p className="font-semibold text-lg text-cream">Navegação</p>
          <ul className="mt-3 space-y-2.5 text-cream/80 text-sm">
            <li><Link className="transition-colors hover:text-cream" to="/produtos">Todas as peças</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/categoria/feminino">Moda Feminina</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/categoria/masculino">Moda Masculina</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/kits">Kits Promocionais</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/kits/montar">Monte seu Kit</Link></li>
          </ul>
        </div>

        <div className="col-span-6 sm:col-span-4 lg:col-span-3">
          <p className="font-semibold text-lg text-cream">Ajuda & Políticas</p>
          <ul className="mt-3 space-y-2.5 text-cream/80 text-sm">
            <li><Link className="transition-colors hover:text-cream" to="/suporte">Central de Ajuda & FAQ</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/suporte#trocas">Trocas e Devoluções (7 dias)</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/suporte#entregas">Prazos e Formas de Entrega</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/suporte#medidas">Tabela de Medidas</Link></li>
            <li><Link className="transition-colors hover:text-cream" to="/admin">Área do Lojista (Painel)</Link></li>
          </ul>
        </div>

        <div className="col-span-12 sm:col-span-4 lg:col-span-3">
          <p className="font-semibold text-lg text-cream">Atendimento</p>
          <div className="mt-3 space-y-2 text-cream/80 text-sm">
            <p><strong className="text-cream">Horário:</strong> Seg a Sex, das 09h às 18h</p>
            <p><strong className="text-cream">Canal Oficial:</strong> WhatsApp & Instagram</p>
            <p className="mt-3 text-xs leading-relaxed text-cream/60">
              🔒 Pagamentos protegidos por criptografia SSL. Seus dados cadastrais e de compras estão 100% seguros.
            </p>
          </div>
        </div>
      </div>
      <div className="border-t border-cream/15 py-6 text-center text-sm text-cream/70">
        © {new Date().getFullYear()} Lisa La Belle — Moda Feminina e Masculina. Todos os direitos reservados.
      </div>
    </footer>
  );
}
