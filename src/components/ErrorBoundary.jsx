import { Component } from 'react';
import { Link } from 'react-router-dom';

// Rede de segurança: se uma página quebrar, a cliente vê uma mensagem com
// saída (voltar/recarregar), nunca uma página em branco. Trocar de rota
// (resetKey = pathname) limpa o erro.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { erro: null };
  }

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    console.error('Erro na página:', erro, info);
  }

  componentDidUpdate(prevProps) {
    if (this.state.erro && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ erro: null });
    }
  }

  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="container-x py-16 text-center md:py-24">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-cta">Lisa La Belle</p>
        <h1 className="mt-3 font-serif text-3xl md:text-4xl">Algo deu errado por aqui</h1>
        <p className="mx-auto mt-4 max-w-md text-ink/80">
          Esta página não carregou como devia. Recarregue para tentar de novo
          ou volte para a loja — sua sacola continua guardada.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="btn-cta"
            onClick={() => window.location.reload()}
          >
            Recarregar a página
          </button>
          <Link
            to="/"
            className="btn-ghost"
            onClick={() => this.setState({ erro: null })}
          >
            Voltar para a loja
          </Link>
        </div>
      </div>
    );
  }
}
