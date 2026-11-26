import { Link } from 'react-router-dom';

export default function NotFound({ message = 'Página não encontrada.' }) {
  return (
    <div className="container-x py-24 text-center">
      <h1 className="text-3xl">{message}</h1>
      <Link to="/produtos" className="btn-cta mt-8">Ver todas as peças</Link>
    </div>
  );
}
