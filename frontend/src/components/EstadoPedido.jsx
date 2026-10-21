import { ESTADOS } from '../services/orderService.js';
import { formatFecha } from '../utils/format.js';

const COLORES = { 'En preparación': 'text-bg-warning', Despachado: 'text-bg-info', Entregado: 'text-bg-success' };

export function EstadoBadge({ estado }) {
  return <span className={`badge ${COLORES[estado] || 'text-bg-secondary'}`}>{estado}</span>;
}

/** Línea de tiempo con los tres estados del pedido y la fecha en que se alcanzó cada uno. */
export default function EstadoPedido({ pedido }) {
  const actual = ESTADOS.indexOf(pedido.estado);
  return (
    <ol className="sv-timeline list-unstyled mb-0" aria-label="Seguimiento del pedido">
      {ESTADOS.map((estado, i) => {
        const registro = pedido.historial.find((h) => h.estado === estado);
        const clase = i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente';
        return (
          <li key={estado} className={`sv-step ${clase}`} aria-current={i === actual ? 'step' : undefined}>
            <span className="sv-dot" aria-hidden="true">{i <= actual ? '✓' : i + 1}</span>
            <div>
              <div className="fw-semibold">{estado}</div>
              <div className="small text-muted">{registro ? formatFecha(registro.fecha) : 'Pendiente'}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
