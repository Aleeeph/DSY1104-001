import { Link } from 'react-router-dom';
import { listarMisPedidos } from '../services/orderService.js';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import { EstadoBadge } from '../components/EstadoPedido.jsx';
import { formatCLP, formatFecha } from '../utils/format.js';

export default function MisPedidos() {
  const { datos: pedidos, cargando, error, recargar } = useCarga(listarMisPedidos, []);

  if (!pedidos) return <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} />;

  return (
    <>
      <h1 className="h3 mb-3">Mis pedidos</h1>
      {pedidos.length === 0 ? (
        <div className="alert alert-info">
          Aún no tienes pedidos. <Link to="/catalogo">Explora el catálogo</Link>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr><th>Pedido</th><th>Fecha</th><th>Entrega</th><th className="text-end">Total</th><th>Estado</th><th><span className="visually-hidden">Ver</span></th></tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td className="fw-semibold">{p.id}</td>
                  <td>{formatFecha(p.fecha)}</td>
                  <td>{p.tipoEntrega === 'retiro' ? 'Retiro en tienda' : `Despacho (${p.courier})`}</td>
                  <td className="text-end">{formatCLP(p.total)}</td>
                  <td><EstadoBadge estado={p.estado} /></td>
                  <td className="text-end"><Link className="btn btn-outline-dark btn-sm" to={`/pedido/${p.id}`}>Ver detalle</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
