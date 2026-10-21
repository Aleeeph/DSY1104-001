import { estadoStock } from '../services/productService.js';

const CONFIG = {
  disponible: { clase: 'text-bg-success', texto: 'Disponible' },
  ultimas: { clase: 'text-bg-warning', texto: 'Últimas unidades' },
  agotado: { clase: 'text-bg-danger', texto: 'Agotado' },
};

export default function StockBadge({ stock, mostrarCantidad = true }) {
  const estado = estadoStock(stock);
  const { clase, texto } = CONFIG[estado];
  return (
    <span className={`badge ${clase}`} data-testid="stock-badge">
      {texto}
      {mostrarCantidad && estado !== 'agotado' ? ` · ${stock}` : ''}
    </span>
  );
}
