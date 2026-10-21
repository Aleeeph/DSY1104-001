// Lógica pura del carrito (sin dependencias de React) para facilitar las pruebas.

export const ENVIO_COSTO = 5990;
export const ENVIO_GRATIS_DESDE = 150000;

export function agregarItem(items, producto, cantidad = 1) {
  if (!producto || producto.stock <= 0) return items;
  const existente = items.find((i) => i.codigo === producto.codigo);
  if (existente) {
    const nueva = Math.min(existente.cantidad + cantidad, producto.stock);
    return items.map((i) =>
      i.codigo === producto.codigo ? { ...i, cantidad: nueva, stock: producto.stock, precio: producto.precio } : i
    );
  }
  return [
    ...items,
    {
      codigo: producto.codigo,
      nombre: producto.nombre,
      categoria: producto.categoria,
      marca: producto.marca,
      precio: producto.precio,
      stock: producto.stock,
      cantidad: Math.max(1, Math.min(cantidad, producto.stock)),
    },
  ];
}

export function cambiarCantidad(items, codigo, cantidad) {
  const n = Math.floor(Number(cantidad));
  if (!Number.isFinite(n) || n <= 0) return quitarItem(items, codigo);
  return items.map((i) => (i.codigo === codigo ? { ...i, cantidad: Math.min(n, i.stock) } : i));
}

export function quitarItem(items, codigo) {
  return items.filter((i) => i.codigo !== codigo);
}

export function subtotal(items) {
  return items.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
}

export function cantidadTotal(items) {
  return items.reduce((acc, i) => acc + i.cantidad, 0);
}

/** Retiro en tienda: $0. Despacho: $5.990, gratis desde $150.000. */
export function calcularEnvio(sub, tipoEntrega) {
  if (tipoEntrega !== 'despacho') return 0;
  return sub >= ENVIO_GRATIS_DESDE || sub === 0 ? 0 : ENVIO_COSTO;
}

export function calcularTotal(sub, tipoEntrega) {
  return sub + calcularEnvio(sub, tipoEntrega);
}
