import { leer, guardar } from '../utils/storage.js';
import { validarCheckout } from '../utils/validators.js';
import { subtotal, calcularEnvio } from '../utils/cart.js';
import { descontarStock, obtenerProducto } from './productService.js';

const CLAVE = 'sv_pedidos';
export const ESTADOS = ['En preparación', 'Despachado', 'Entregado'];

function diasAtras(n, hora = 12) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hora, 0, 0, 0);
  return d.toISOString();
}

function itemSeed(codigo, cantidad) {
  const p = obtenerProducto(codigo);
  return { codigo, nombre: p.nombre, categoria: p.categoria, precio: p.precio, cantidad };
}

/** Pedidos de demostración para que el historial y los reportes no estén vacíos. */
function crearSeed() {
  const base = (id, dias, items, tipo, estado, tracking, courier) => {
    const sub = subtotal(items);
    const envio = calcularEnvio(sub, tipo);
    const fecha = diasAtras(dias);
    const historial = [{ estado: 'En preparación', fecha }];
    if (estado !== 'En preparación') historial.push({ estado: 'Despachado', fecha: diasAtras(dias - 1) });
    if (estado === 'Entregado') historial.push({ estado: 'Entregado', fecha: diasAtras(Math.max(dias - 3, 0)) });
    return {
      id,
      usuarioId: 3,
      clienteNombre: 'Cliente Demo',
      clienteEmail: 'cliente@sonidovivo.cl',
      clienteTelefono: '+56 9 3333 3333',
      items,
      subtotal: sub,
      envio,
      total: sub + envio,
      tipoEntrega: tipo,
      direccion: tipo === 'despacho' ? 'Av. Los Carrera 1234' : '',
      comuna: tipo === 'despacho' ? 'Concepción' : '',
      region: tipo === 'despacho' ? 'Biobío' : '',
      courier: courier || '',
      metodoPago: 'transferencia',
      nroOperacion: 'OP' + (100000 + id.length * 7919),
      estado,
      tracking: tracking || '',
      historial,
      fecha,
    };
  };
  return [
    base('PV-0001', 20, [itemSeed('GA001', 1), itemSeed('AC001', 2)], 'despacho', 'Entregado', 'STK458812', 'Starken'),
    base('PV-0002', 9, [itemSeed('MI001', 2)], 'retiro', 'Entregado'),
    base('PV-0003', 3, [itemSeed('PE001', 1), itemSeed('AC007', 1)], 'despacho', 'Despachado', 'CHX771203', 'Chilexpress'),
    base('PV-0004', 1, [itemSeed('AM001', 1)], 'retiro', 'En preparación'),
  ];
}

export function listarPedidos() {
  let pedidos = leer(CLAVE, null);
  if (!pedidos) {
    pedidos = crearSeed();
    guardar(CLAVE, pedidos);
  }
  return pedidos;
}

export function obtenerPedido(id) {
  return listarPedidos().find((p) => p.id === id) || null;
}

export function listarPedidosDeUsuario(usuarioId) {
  return listarPedidos()
    .filter((p) => p.usuarioId === usuarioId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

function siguienteId(pedidos) {
  const max = pedidos.reduce((m, p) => Math.max(m, parseInt(p.id.replace('PV-', ''), 10) || 0), 0);
  return 'PV-' + String(max + 1).padStart(4, '0');
}

/**
 * Crea un pedido: valida datos, descuenta el stock automáticamente y registra el primer estado.
 * Lanza un Error con { errores } si el formulario es inválido, o un Error simple si no hay stock.
 */
export function crearPedido({ usuario, items, datos }) {
  if (!items || items.length === 0) throw new Error('El carrito está vacío.');
  const errores = validarCheckout(datos);
  if (Object.keys(errores).length) throw Object.assign(new Error('Revisa los datos del pedido.'), { errores });

  descontarStock(items); // lanza error si algún producto no tiene stock suficiente

  const pedidos = listarPedidos();
  const sub = subtotal(items);
  const envio = calcularEnvio(sub, datos.tipoEntrega);
  const fecha = new Date().toISOString();
  const despacho = datos.tipoEntrega === 'despacho';
  const pedido = {
    id: siguienteId(pedidos),
    usuarioId: usuario.id,
    clienteNombre: datos.nombre.trim(),
    clienteEmail: datos.email.trim(),
    clienteTelefono: datos.telefono.trim(),
    items: items.map((i) => ({ codigo: i.codigo, nombre: i.nombre, categoria: i.categoria, precio: i.precio, cantidad: i.cantidad })),
    subtotal: sub,
    envio,
    total: sub + envio,
    tipoEntrega: datos.tipoEntrega,
    direccion: despacho ? datos.direccion.trim() : '',
    comuna: despacho ? datos.comuna.trim() : '',
    region: despacho ? datos.region.trim() : '',
    courier: despacho ? datos.courier : '',
    metodoPago: datos.metodoPago,
    nroOperacion: datos.metodoPago === 'transferencia' ? datos.nroOperacion.trim() : '',
    estado: ESTADOS[0],
    tracking: '',
    historial: [{ estado: ESTADOS[0], fecha }],
    fecha,
  };
  guardar(CLAVE, [...pedidos, pedido]);
  return pedido;
}

/** Avanza el estado de un pedido en orden. El despacho exige N° de seguimiento. */
export function actualizarEstado(id, nuevoEstado, { tracking = '' } = {}) {
  const pedidos = listarPedidos();
  const pedido = pedidos.find((p) => p.id === id);
  if (!pedido) throw new Error('El pedido no existe.');
  const actual = ESTADOS.indexOf(pedido.estado);
  const destino = ESTADOS.indexOf(nuevoEstado);
  if (destino !== actual + 1) {
    throw new Error(`Solo se puede pasar de "${pedido.estado}" al estado siguiente.`);
  }
  const trackingLimpio = String(tracking).trim();
  if (nuevoEstado === 'Despachado' && pedido.tipoEntrega === 'despacho' && trackingLimpio.length < 5) {
    throw new Error('Ingresa el número de seguimiento del courier (mínimo 5 caracteres).');
  }
  const fecha = new Date().toISOString();
  const actualizado = {
    ...pedido,
    estado: nuevoEstado,
    tracking: nuevoEstado === 'Despachado' && pedido.tipoEntrega === 'despacho' ? trackingLimpio : pedido.tracking,
    historial: [...pedido.historial, { estado: nuevoEstado, fecha }],
  };
  guardar(CLAVE, pedidos.map((p) => (p.id === id ? actualizado : p)));
  return actualizado;
}

/** Resumen de ventas entre dos fechas (aaaa-mm-dd, inclusivas). */
export function resumenVentas(pedidos, desde, hasta) {
  const filtrados = pedidos.filter((p) => {
    const dia = p.fecha.slice(0, 10);
    // fecha ISO en UTC: se compara con la fecha local para evitar desfases de un día
    const local = new Date(p.fecha);
    const diaLocal = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}-${String(local.getDate()).padStart(2, '0')}`;
    const d = diaLocal || dia;
    return (!desde || d >= desde) && (!hasta || d <= hasta);
  });
  const totalVentas = filtrados.reduce((a, p) => a + p.total, 0);
  const porCategoria = {};
  const porProducto = {};
  for (const p of filtrados) {
    for (const it of p.items) {
      porCategoria[it.categoria] = (porCategoria[it.categoria] || 0) + it.precio * it.cantidad;
      const acc = porProducto[it.codigo] || { codigo: it.codigo, nombre: it.nombre, unidades: 0, monto: 0 };
      acc.unidades += it.cantidad;
      acc.monto += it.precio * it.cantidad;
      porProducto[it.codigo] = acc;
    }
  }
  return {
    cantidadPedidos: filtrados.length,
    totalVentas,
    ticketPromedio: filtrados.length ? Math.round(totalVentas / filtrados.length) : 0,
    porCategoria: Object.entries(porCategoria)
      .map(([categoria, monto]) => ({ categoria, monto }))
      .sort((a, b) => b.monto - a.monto),
    topProductos: Object.values(porProducto).sort((a, b) => b.unidades - a.unidades || b.monto - a.monto).slice(0, 5),
  };
}
