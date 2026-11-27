import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { obtenerProducto } from '../services/productService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import StockBadge from '../components/StockBadge.jsx';
import { formatCLP } from '../utils/format.js';

export default function ProductoDetalle() {
  const { codigo } = useParams();
  const { usuario } = useAuth();
  const { agregar, items } = useCart();
  const [cantidad, setCantidad] = useState(1);
  const [aviso, setAviso] = useState('');
  const { datos: producto, cargando, error, recargar } = useCarga(() => obtenerProducto(codigo), [codigo]);

  if (cargando && !producto) return <EstadoCarga cargando />;
  if (!producto) {
    return error.includes('no existe') ? (
      <div className="alert alert-warning">
        El producto <strong>{codigo}</strong> no existe. <Link to="/catalogo">Volver al catálogo</Link>
      </div>
    ) : (
      <EstadoCarga error={error} onReintentar={recargar} />
    );
  }

  const enCarrito = items.find((i) => i.codigo === producto.codigo)?.cantidad || 0;
  const disponible = producto.stock - enCarrito;
  const puedeComprar = usuario?.rol === 'Cliente';

  const agregarAlCarrito = (e) => {
    e.preventDefault();
    const n = Math.floor(Number(cantidad));
    if (!Number.isFinite(n) || n < 1) {
      setAviso('Ingresa una cantidad válida (mínimo 1).');
      return;
    }
    if (n > disponible) {
      setAviso(`Solo puedes agregar ${disponible} unidad(es) más de este producto.`);
      return;
    }
    agregar(producto, n);
    setAviso(`Se agregaron ${n} unidad(es) al carrito.`);
    setCantidad(1);
  };

  return (
    <>
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/catalogo">Catálogo</Link></li>
          <li className="breadcrumb-item">{producto.categoria}</li>
          <li className="breadcrumb-item active" aria-current="page">{producto.nombre}</li>
        </ol>
      </nav>
      <div className="row g-4">
        <div className="col-12 col-md-5">
          <div className="sv-detail-img" aria-hidden="true">{producto.categoria}</div>
        </div>
        <div className="col-12 col-md-7">
          <div className="text-muted small">{producto.marca} · Código {producto.codigo}</div>
          <h1 className="h3">{producto.nombre}</h1>
          <p className="text-muted">Modelo {producto.modelo}</p>
          <p className="display-6 fw-bold">{formatCLP(producto.precio)}</p>
          <p><StockBadge stock={producto.stock} /></p>
          <p>{producto.descripcion}</p>
          {aviso && <div className="alert alert-info" role="status">{aviso}</div>}
          {puedeComprar ? (
            <form className="d-flex gap-2 align-items-end flex-wrap" onSubmit={agregarAlCarrito}>
              <div>
                <label htmlFor="cantidad" className="form-label small mb-1">Cantidad</label>
                <input id="cantidad" type="number" min="1" max={producto.stock} className="form-control" style={{ width: 110 }} value={cantidad} onChange={(e) => setCantidad(e.target.value)} disabled={disponible <= 0} />
              </div>
              <button type="submit" className="btn btn-dark" disabled={disponible <= 0}>
                {producto.stock <= 0 ? 'Sin stock' : disponible <= 0 ? 'Ya tienes todo el stock en tu carrito' : 'Agregar al carrito'}
              </button>
              {enCarrito > 0 && <Link to="/carrito" className="btn btn-outline-dark">Ver carrito ({enCarrito})</Link>}
            </form>
          ) : (
            <div className="alert alert-secondary mb-0">Las compras están habilitadas para cuentas de cliente.</div>
          )}
        </div>
      </div>
    </>
  );
}
