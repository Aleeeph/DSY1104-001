import { useState } from 'react';
import { obtenerResumenVentas } from '../services/orderService.js';
import { listarProductos, UMBRAL_STOCK_BAJO } from '../services/productService.js';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import { formatCLP, fechaISO } from '../utils/format.js';

function hace(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return fechaISO(d);
}

export default function Reportes() {
  const [rango, setRango] = useState({ desde: hace(30), hasta: fechaISO() });
  const [error, setError] = useState('');
  const { datos: resumen, cargando, error: errorResumen, recargar } = useCarga(
    () => obtenerResumenVentas(rango),
    [rango.desde, rango.hasta]
  );
  const { datos: productos } = useCarga(listarProductos, []);

  if (!resumen) return <EstadoCarga cargando={cargando} error={errorResumen} onReintentar={recargar} />;

  const criticos = (productos ?? []).filter((p) => p.stock <= UMBRAL_STOCK_BAJO).sort((a, b) => a.stock - b.stock);
  const maxCategoria = Math.max(1, ...resumen.porCategoria.map((c) => c.monto));

  const cambiar = (e) => {
    const nuevo = { ...rango, [e.target.name]: e.target.value };
    if (nuevo.desde && nuevo.hasta && nuevo.desde > nuevo.hasta) {
      setError('La fecha "desde" no puede ser posterior a la fecha "hasta".');
      return;
    }
    setError('');
    setRango(nuevo);
  };

  return (
    <>
      <h1 className="h3 mb-1">Resumen de ventas</h1>
      <p className="text-muted">Ventas por período, categoría y producto.</p>

      <form className="row g-2 mb-3" aria-label="Período del reporte" onSubmit={(e) => e.preventDefault()}>
        <div className="col-6 col-md-3">
          <label htmlFor="rep-desde" className="form-label small mb-1">Desde</label>
          <input id="rep-desde" name="desde" type="date" className="form-control" value={rango.desde} onChange={cambiar} />
        </div>
        <div className="col-6 col-md-3">
          <label htmlFor="rep-hasta" className="form-label small mb-1">Hasta</label>
          <input id="rep-hasta" name="hasta" type="date" className="form-control" value={rango.hasta} onChange={cambiar} />
        </div>
      </form>
      {error && <div className="alert alert-warning" role="alert">{error}</div>}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card sv-card h-100"><div className="card-body"><div className="text-muted small">Ventas del período</div><div className="fs-3 fw-bold" data-testid="total-ventas">{formatCLP(resumen.totalVentas)}</div></div></div>
        </div>
        <div className="col-6 col-md-4">
          <div className="card sv-card h-100"><div className="card-body"><div className="text-muted small">Pedidos</div><div className="fs-3 fw-bold" data-testid="cant-pedidos">{resumen.cantidadPedidos}</div></div></div>
        </div>
        <div className="col-6 col-md-4">
          <div className="card sv-card h-100"><div className="card-body"><div className="text-muted small">Ticket promedio</div><div className="fs-3 fw-bold">{formatCLP(resumen.ticketPromedio)}</div></div></div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="card sv-card h-100">
            <div className="card-body">
              <h2 className="h5">Ventas por categoría</h2>
              {resumen.porCategoria.length === 0 ? (
                <p className="text-muted mb-0">No hay ventas en el período seleccionado.</p>
              ) : (
                resumen.porCategoria.map((c) => (
                  <div key={c.categoria} className="mb-2">
                    <div className="d-flex justify-content-between small"><span>{c.categoria}</span><strong>{formatCLP(c.monto)}</strong></div>
                    <div className="progress" role="progressbar" aria-label={`Ventas de ${c.categoria}`} aria-valuenow={Math.round((c.monto / maxCategoria) * 100)} aria-valuemin="0" aria-valuemax="100">
                      <div className="progress-bar sv-bar" style={{ width: `${(c.monto / maxCategoria) * 100}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-6">
          <div className="card sv-card h-100">
            <div className="card-body">
              <h2 className="h5">Productos más vendidos</h2>
              {resumen.topProductos.length === 0 ? (
                <p className="text-muted mb-0">Sin datos para mostrar.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm mb-0">
                    <thead><tr><th>Producto</th><th className="text-end">Unid.</th><th className="text-end">Monto</th></tr></thead>
                    <tbody>
                      {resumen.topProductos.map((p) => (
                        <tr key={p.codigo}><td>{p.nombre}</td><td className="text-end">{p.unidades}</td><td className="text-end">{formatCLP(p.monto)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="col-12">
          <div className="card sv-card">
            <div className="card-body">
              <h2 className="h5">Alertas de stock (≤ {UMBRAL_STOCK_BAJO} unidades)</h2>
              {criticos.length === 0 ? (
                <p className="text-muted mb-0">Todos los productos tienen stock suficiente.</p>
              ) : (
                <ul className="list-inline mb-0">
                  {criticos.map((p) => (
                    <li key={p.codigo} className="list-inline-item mb-1">
                      <span className={`badge ${p.stock === 0 ? 'text-bg-danger' : 'text-bg-warning'}`}>{p.codigo} · {p.nombre} ({p.stock})</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
