import { api } from './apiClient.js';
import { validarCheckout } from '../utils/validators.js';
import { lanzarSiHayErrores } from '../utils/errores.js';

export const ESTADOS = ['En preparación', 'Despachado', 'Entregado'];

export function listarPedidos() {
  return api('/api/pedidos');
}

export function listarMisPedidos() {
  return api('/api/pedidos/mis');
}

export function obtenerPedido(id) {
  return api(`/api/pedidos/${encodeURIComponent(id)}`);
}

/**
 * Confirma un pedido. El backend valida el stock, usa los precios vigentes del catálogo y descuenta
 * las unidades en una transacción. Lanza un Error con { errores } si el formulario es inválido.
 */
export function crearPedido({ items, datos }) {
  if (!items || items.length === 0) throw new Error('El carrito está vacío.');
  lanzarSiHayErrores(validarCheckout(datos), 'Revisa los datos del pedido.');
  return api('/api/pedidos', {
    metodo: 'POST',
    cuerpo: {
      items: items.map((i) => ({ codigo: i.codigo, cantidad: i.cantidad })),
      nombre: datos.nombre.trim(),
      email: datos.email.trim(),
      telefono: datos.telefono.trim(),
      tipoEntrega: datos.tipoEntrega,
      direccion: (datos.direccion || '').trim(),
      comuna: (datos.comuna || '').trim(),
      region: datos.region || '',
      courier: datos.courier || '',
      metodoPago: datos.metodoPago,
      nroOperacion: (datos.nroOperacion || '').trim(),
    },
  });
}

/** Avanza el estado de un pedido en orden. El despacho exige N° de seguimiento. */
export function actualizarEstado(id, nuevoEstado, { tracking = '' } = {}) {
  return api(`/api/pedidos/${encodeURIComponent(id)}/estado`, {
    metodo: 'PATCH',
    cuerpo: { estado: nuevoEstado, tracking: String(tracking).trim() },
  });
}

/** Resumen de ventas entre dos fechas (aaaa-mm-dd, inclusivas), calculado por el backend. */
export function obtenerResumenVentas({ desde, hasta }) {
  const parametros = new URLSearchParams();
  if (desde) parametros.set('desde', desde);
  if (hasta) parametros.set('hasta', hasta);
  const consulta = parametros.toString();
  return api(`/api/reportes/ventas${consulta ? `?${consulta}` : ''}`);
}
