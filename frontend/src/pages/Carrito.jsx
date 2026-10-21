import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatCLP } from '../utils/format.js';
import { ENVIO_COSTO, ENVIO_GRATIS_DESDE } from '../utils/cart.js';

export default function Carrito() {
  const { items, cambiar, quitar, vaciar, subtotal } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="text-center py-5">
        <div className="display-1" aria-hidden="true">🛒</div>
        <h1 className="h4">Tu carrito está vacío</h1>
        <p className="text-muted">Agrega instrumentos o accesorios desde el catálogo.</p>
        <Link to="/catalogo" className="btn btn-dark">Ir al catálogo</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="h3 mb-3">Tu carrito</h1>
      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="table-responsive">
            <table className="table align-middle">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="text-end">Precio</th>
                  <th style={{ width: 130 }}>Cantidad</th>
                  <th className="text-end">Total</th>
                  <th><span className="visually-hidden">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.codigo}>
                    <td>
                      <Link to={`/producto/${i.codigo}`} className="fw-semibold text-decoration-none">{i.nombre}</Link>
                      <div className="small text-muted">{i.marca} · {i.codigo}</div>
                    </td>
                    <td className="text-end">{formatCLP(i.precio)}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        max={i.stock}
                        className="form-control form-control-sm"
                        aria-label={`Cantidad de ${i.nombre}`}
                        value={i.cantidad}
                        onChange={(e) => cambiar(i.codigo, e.target.value)}
                      />
                      <div className="form-text">Máx. {i.stock}</div>
                    </td>
                    <td className="text-end fw-semibold">{formatCLP(i.precio * i.cantidad)}</td>
                    <td className="text-end">
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => quitar(i.codigo)} aria-label={`Quitar ${i.nombre}`}>
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn btn-link text-danger p-0" onClick={vaciar}>Vaciar carrito</button>
        </div>
        <div className="col-12 col-lg-4">
          <div className="card sv-card">
            <div className="card-body">
              <h2 className="h5">Resumen</h2>
              <div className="d-flex justify-content-between"><span>Subtotal</span><strong data-testid="subtotal">{formatCLP(subtotal)}</strong></div>
              <p className="small text-muted mt-2">
                El costo de despacho se calcula al confirmar el pedido: {formatCLP(ENVIO_COSTO)} (gratis desde {formatCLP(ENVIO_GRATIS_DESDE)}). Retiro en tienda sin costo.
              </p>
              <button type="button" className="btn btn-dark w-100" onClick={() => navigate('/checkout')}>
                Continuar con el pedido
              </button>
              <Link to="/catalogo" className="btn btn-link w-100">Seguir comprando</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
