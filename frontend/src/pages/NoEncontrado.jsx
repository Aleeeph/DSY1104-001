import { Link } from 'react-router-dom';

export default function NoEncontrado() {
  return (
    <div className="text-center py-5">
      <div className="display-1" aria-hidden="true">🎻</div>
      <h1 className="h3">Página no encontrada</h1>
      <p className="text-muted">La dirección que buscas no existe o fue movida.</p>
      <Link to="/" className="btn btn-dark">Ir al inicio</Link>
    </div>
  );
}
