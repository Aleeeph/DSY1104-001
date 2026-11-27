import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { obtenerPedido } from '../services/orderService.js';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import EstadoPedido, { EstadoBadge } from '../components/EstadoPedido.jsx';
import { formatCLP, formatFecha } from '../utils/format.js';

export default function PedidoDetalle() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const location = useLocation();
  const { datos: pedido, cargando, error, recargar } = useCarga(() => obtenerPedido(id), [id]);
  const esPersonal = usuario.rol !== 'Cliente';

  if (cargando && !pedido) return <EstadoCarga cargando />;
  if (!pedido) {
    // 403: el pedido pertenece a otro cliente. 404: no existe.
    return error ? (
      <div className="alert alert-warning">
        {error} <Link to={esPersonal ? '/gestion/pedidos' : '/mis-pedidos'}>Volver a los pedidos</Link>
      </div>
    ) : (
      <EstadoCarga error={error} onReintentar={recargar} />
    );
  }

  return (
    <>
      {location.state?.nuevo && (
        <div className="alert alert-success" role="status">
          Pedido confirmado. Número de pedido: <strong>{pedido.id}</strong>. Se revisará el pago y se informará cuando el pedido esté en camino.
        </div>
      )}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">Pedido {pedido.id} <EstadoBadge estado={pedido.estado} /></h1>
        <Link to={esPersonal ? '/gestion/pedidos' : '/mis-pedidos'} className="btn btn-outline-dark btn-sm">Volver</Link>
      </div>
      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="card sv-card mb-3">
            <div className="card-body">
              <h2 className="h5">Productos</h2>
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead><tr><th>Producto</th><th className="text-end">Cant.</th><th className="text-end">Precio</th><th className="text-end">Total</th></tr></thead>
                  <tbody>
                    {pedido.items.map((i) => (
                      <tr key={i.codigo}>
                        <td>{i.nombre}</td>
                        <td className="text-end">{i.cantidad}</td>
                        <td className="text-end">{formatCLP(i.precio)}</td>
                        <td className="text-end">{formatCLP(i.precio * i.cantidad)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr><td colSpan="3" className="text-end">Subtotal</td><td className="text-end">{formatCLP(pedido.subtotal)}</td></tr>
                    <tr><td colSpan="3" className="text-end">Envío</td><td className="text-end">{pedido.envio ? formatCLP(pedido.envio) : 'Gratis'}</td></tr>
                    <tr className="fw-bold"><td colSpan="3" className="text-end">Total</td><td className="text-end">{formatCLP(pedido.total)}</td></tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
          <div className="card sv-card">
            <div className="card-body">
              <h2 className="h5">Datos del pedido</h2>
              <dl className="row mb-0 small">
                <dt className="col-sm-4">Fecha</dt><dd className="col-sm-8">{formatFecha(pedido.fecha)}</dd>
                <dt className="col-sm-4">Cliente</dt><dd className="col-sm-8">{pedido.clienteNombre} · {pedido.clienteEmail} · {pedido.clienteTelefono}</dd>
                <dt className="col-sm-4">Entrega</dt>
                <dd className="col-sm-8">
                  {pedido.tipoEntrega === 'retiro'
                    ? 'Retiro en tienda (Viña del Mar)'
                    : `Despacho por ${pedido.courier}: ${pedido.direccion}, ${pedido.comuna}, ${pedido.region}`}
                </dd>
                <dt className="col-sm-4">Pago</dt>
                <dd className="col-sm-8">
                  {pedido.metodoPago === 'transferencia' ? `Transferencia (operación ${pedido.nroOperacion})` : 'Pago en tienda al retirar'}
                </dd>
                {pedido.tracking && (<><dt className="col-sm-4">N° de seguimiento</dt><dd className="col-sm-8"><strong>{pedido.tracking}</strong> ({pedido.courier})</dd></>)}
              </dl>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-5">
          <div className="card sv-card">
            <div className="card-body">
              <h2 className="h5 mb-3">Seguimiento</h2>
              <EstadoPedido pedido={pedido} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
