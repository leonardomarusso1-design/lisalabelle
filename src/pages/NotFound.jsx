import { Link } from 'react-router-dom';
import Seo from '../components/Seo';

export default function NotFound({ message = 'Página não encontrada.' }) {
  return (
    <div className="container-x py-24 text-center">
      <Seo title="Página não encontrada" description="Esse endereço não existe na Lisa La Belle." />
      <h1 className="text-3xl">{message}</h1>
      <Link to="/produtos" className="btn-cta mt-8">Ver as peças</Link>
    </div>
  );
}
