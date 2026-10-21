import { Link } from 'react-router-dom';
import StockBadge from './StockBadge.jsx';
import { formatCLP } from '../utils/format.js';
import { iconoCategoria } from '../utils/categorias.js';

export default function ProductCard({ producto, onAgregar, puedeComprar = false }) {
  const agotado = producto.stock <= 0;
  return (
    <div className="card h-100 sv-card" data-testid={`producto-${producto.codigo}`}>
      <div className="sv-card-img" aria-hidden="true">
        {iconoCategoria(producto.categoria)}
      </div>
      <div className="card-body d-flex flex-column">
        <div className="small text-muted">
          {producto.marca} · {producto.codigo}
        </div>
        <h2 className="h6 card-title">
          <Link to={`/producto/${producto.codigo}`} className="stretched-link-off text-decoration-none">
            {producto.nombre}
          </Link>
        </h2>
        <div className="small text-muted mb-2">Modelo {producto.modelo}</div>
        <div className="mt-auto">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong className="fs-5">{formatCLP(producto.precio)}</strong>
            <StockBadge stock={producto.stock} />
          </div>
          {puedeComprar && (
            <button type="button" className="btn btn-dark w-100" disabled={agotado} onClick={() => onAgregar(producto)}>
              {agotado ? 'Sin stock' : 'Agregar al carrito'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
