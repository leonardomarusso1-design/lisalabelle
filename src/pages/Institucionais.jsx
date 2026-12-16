import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { useStore } from '../context/StoreContext';
import { moneyFromCents } from '../lib/format';

function Pagina({ titulo, description, children }) {
  return (
    <>
      <Seo title={titulo} description={description} />
      <article className="container-x max-w-3xl py-10 md:py-14">
        <nav aria-label="Trilha" className="mb-5 text-sm text-muted">
          <Link to="/" className="hover:text-cta">Início</Link> <span aria-hidden="true">/</span> {titulo}
        </nav>
        <h1 className="font-serif text-3xl md:text-4xl">{titulo}</h1>
        <div className="mt-6 space-y-4 text-ink/85 leading-relaxed">{children}</div>
      </article>
    </>
  );
}

export function Trocas() {
  const store = useStore();
  return (
    <Pagina
      titulo="Trocas e devoluções"
      description="Prazo de desistência de 7 dias depois do recebimento, conforme o Código de Defesa do Consumidor."
    >
      <p>Em compra feita pela internet, você pode desistir em até 7 dias corridos depois de receber o produto. Esse prazo é o direito de arrependimento do Código de Defesa do Consumidor (art. 49).</p>
      <p>A peça precisa estar sem uso, com a etiqueta e em condição de ser vendida de novo. Avise a loja dentro do prazo. O estorno é feito pelo mesmo meio de pagamento, no app da InfinitePay, depois que a loja recebe a peça.</p>
      <p>O endereço para postagem {store.endereco ? `é ${store.endereco}.` : 'ainda não foi publicado. Ele é informado no atendimento, quando você pede a desistência.'}</p>
      <p>A loja não promete frete de troca gratuito. O custo da postagem de volta é combinado no atendimento, salvo quando a lei exigir o contrário.</p>
      <p><Link to="/contato" className="font-semibold text-cta underline">Falar com a loja</Link></p>
    </Pagina>
  );
}

export function Frete() {
  const store = useStore();
  return (
    <Pagina
      titulo="Frete e prazo"
      description="O frete da Lisa La Belle é calculado pelo CEP, com Correios e outras transportadoras."
    >
      <p>No produto e no checkout, informe o CEP de entrega. A loja consulta Correios e outras transportadoras pelo Melhor Envio e mostra o nome do serviço, o preço e o prazo em dias úteis quando a transportadora informa esse prazo.</p>
      <p>O valor escolhido entra no total pago na InfinitePay. O servidor calcula o frete de novo na hora do pedido. O preço que aparece na tela não é o que a loja cobra se a cotação tiver mudado: vale a cotação nova do mesmo serviço.</p>
      {store.freteGratisAPartirCentavos != null && (
        <p>Frete grátis em compras a partir de {moneyFromCents(store.freteGratisAPartirCentavos)}. O serviço da transportadora continua aparecendo, com preço zero.</p>
      )}
      {store.freteCentavos != null && (
        <p>
          Se a cotação não responder, a loja usa o frete que publicou
          {store.freteCentavos === 0 ? ', que está grátis.' : `: ${moneyFromCents(store.freteCentavos)}.`}
        </p>
      )}
      {store.freteCentavos == null && (
        <p>Se a cotação não responder e a loja não tiver publicado um frete reserva, a compra não segue para o pagamento.</p>
      )}
      {store.prazoEnvio && <p>Prazo informado pela loja, além da cotação: {store.prazoEnvio}.</p>}
      <p>O rastreio, quando existir, é enviado pelo canal de contato da loja depois do despacho.</p>
    </Pagina>
  );
}

export function Privacidade() {
  const store = useStore();
  return (
    <Pagina
      titulo="Privacidade"
      description="Quais dados a Lisa La Belle pede para entregar o pedido e como o pagamento é feito."
    >
      <p>Para entregar o pedido, pedimos nome, e-mail, celular e endereço. Esses dados também são enviados à InfinitePay para preencher o checkout. O pagamento acontece no site da InfinitePay. Esta loja não recebe nem guarda o número do cartão.</p>
      <p>A sacola fica salva neste navegador. O acesso do lojista usa um cookie seguro, que o visitante não recebe.</p>
      <p>O site é publicado na Vercel. Os dados do pedido ficam armazenados com um provedor de banco de dados seguro. Não vendemos esses dados.</p>
      {store.email
        ? <p>Para pedir uma correção ou a exclusão dos seus dados de pedido, escreva para {store.email}.</p>
        : <p>O e-mail para pedidos sobre os seus dados ainda não foi publicado. Use o contato da loja quando ele estiver disponível.</p>}
      {(store.razaoSocial || store.cnpj) && (
        <p>{[store.razaoSocial, store.cnpj && `CNPJ ${store.cnpj}`].filter(Boolean).join(' · ')}</p>
      )}
    </Pagina>
  );
}

export function Termos() {
  const store = useStore();
  return (
    <Pagina
      titulo="Termos de uso"
      description="Condições de compra na Lisa La Belle: pagamento, frete, troca e dados publicados da loja."
    >
      <p>A compra vale para as peças publicadas no catálogo, no preço e no estoque mostrados na hora do pedido. Cor, tamanho e quantidade que não aparecem, ou estão indisponíveis, não podem ser vendidos.</p>
      <p>O pagamento é feito no checkout da InfinitePay, com Pix ou cartão. A loja não recebe nem guarda o número do cartão.</p>
      <p>O frete é calculado de novo no servidor, pelo CEP. A política de envio está na página de frete. A desistência em até 7 dias depois do recebimento está na página de trocas.</p>
      <p>Os dados do pedido servem para entregar e atender. O detalhe está na página de privacidade.</p>
      {(store.razaoSocial || store.cnpj || store.email) && (
        <p>{[store.razaoSocial, store.cnpj && `CNPJ ${store.cnpj}`, store.email].filter(Boolean).join(' · ')}</p>
      )}
      <p>
        <Link to="/frete" className="font-semibold text-cta underline">Frete</Link>
        {' · '}
        <Link to="/trocas" className="font-semibold text-cta underline">Trocas</Link>
        {' · '}
        <Link to="/privacidade" className="font-semibold text-cta underline">Privacidade</Link>
      </p>
    </Pagina>
  );
}

export function Contato() {
  const store = useStore();
  const canais = [
    store.whatsapp && { rotulo: 'WhatsApp', href: `https://wa.me/${store.whatsapp}` },
    store.email && { rotulo: store.email, href: `mailto:${store.email}` },
    store.instagram && { rotulo: 'Instagram', href: store.instagram },
  ].filter(Boolean);

  return (
    <Pagina
      titulo="Contato"
      description="Canais publicados pela Lisa La Belle para dúvidas sobre pedido, troca e entrega."
    >
      {store.endereco && <p>Endereço: {store.endereco}</p>}
      {store.cnpj && <p>CNPJ: {store.cnpj}</p>}
      {canais.length === 0 && <p>Nenhum canal de contato foi publicado ainda.</p>}
      <ul className="space-y-3">
        {canais.map((canal) => (
          <li key={canal.href}>
            <a href={canal.href} target="_blank" rel="noreferrer" className="font-semibold text-cta underline">{canal.rotulo}</a>
          </li>
        ))}
      </ul>
    </Pagina>
  );
}
