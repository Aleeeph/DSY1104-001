import { useState } from 'react';
import { Link } from 'react-router-dom';
import { listarPedidos, actualizarEstado, ESTADOS } from '../services/orderService.js';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import { EstadoBadge } from '../components/EstadoPedido.jsx';
import { formatCLP, formatFecha } from '../utils/format.js';

function FilaPedido({ pedido, onActualizado }) {
  const [tracking, setTracking] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const siguiente = ESTADOS[ESTADOS.indexOf(pedido.estado) + 1];
  const pideTracking = siguiente === 'Despachado' && pedido.tipoEntrega === 'despacho';

  const avanzar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await actualizarEstado(pedido.id, siguiente, { tracking });
      setTracking('');
      onActualizado();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <tr>
      <td className="fw-semibold"><Link to={`/pedido/${pedido.id}`}>{pedido.id}</Link></td>
      <td>{formatFecha(pedido.fecha)}</td>
      <td>{pedido.clienteNombre}</td>
      <td>{pedido.tipoEntrega === 'retiro' ? 'Retiro' : `Despacho (${pedido.courier})`}</td>
      <td className="text-end">{formatCLP(pedido.total)}</td>
      <td><EstadoBadge estado={pedido.estado} /></td>
      <td style={{ minWidth: 220 }}>
        {siguiente ? (
          <form onSubmit={avanzar} className="d-flex flex-column gap-1">
            {pideTracking && (
              <input
                className="form-control form-control-sm"
                placeholder="N° de seguimiento"
                aria-label={`N° de seguimiento del pedido ${pedido.id}`}
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
              />
            )}
            <button type="submit" className="btn btn-dark btn-sm" disabled={enviando}>
              Marcar como {siguiente.toLowerCase()}
            </button>
            {error && <div className="text-danger small" role="alert">{error}</div>}
          </form>
        ) : (
          <span className="text-muted small">Pedido finalizado</span>
        )}
      </td>
    </tr>
  );
}

export default function GestionPedidos() {
  const { datos: pedidos, cargando, error, recargar } = useCarga(listarPedidos, []);
  const [filtro, setFiltro] = useState('');

  if (!pedidos) return <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} />;

  const visibles = pedidos
    .filter((p) => !filtro || p.estado === filtro)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end mb-3 gap-2">
        <div>
          <h1 className="h3 mb-1">Gestión de pedidos</h1>
          <p className="text-muted mb-0">Actualiza el estado de los pedidos; el cliente lo ve en su seguimiento.</p>
        </div>
        <div>
          <label htmlFor="filtro-estado" className="form-label small mb-1">Filtrar por estado</label>
          <select id="filtro-estado" className="form-select" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
      </div>
      {visibles.length === 0 ? (
        <div className="alert alert-info">No hay pedidos con ese estado.</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th className="text-end">Total</th><th>Estado</th><th>Acción</th></tr>
            </thead>
            <tbody>
              {visibles.map((p) => <FilaPedido key={p.id} pedido={p} onActualizado={recargar} />)}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
