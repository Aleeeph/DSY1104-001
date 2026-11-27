import { api } from './apiClient.js';
import { validarProducto } from '../utils/validators.js';
import { lanzarSiHayErrores } from '../utils/errores.js';

export const UMBRAL_STOCK_BAJO = 3;

export function listarProductos() {
  return api('/api/productos');
}

export async function listarCategorias() {
  const categorias = await api('/api/categorias');
  return categorias.map((c) => c.nombre);
}

export function obtenerProducto(codigo) {
  return api(`/api/productos/${encodeURIComponent(codigo)}`);
}

/** Estado de disponibilidad según el stock: agotado, ultimas o disponible. */
export function estadoStock(stock) {
  if (stock <= 0) return 'agotado';
  if (stock <= UMBRAL_STOCK_BAJO) return 'ultimas';
  return 'disponible';
}

export function filtrarProductos(productos, { texto = '', categoria = '', marca = '', soloDisponibles = false, precioMax = null, orden = '' } = {}) {
  const t = texto.trim().toLowerCase();
  let res = productos.filter((p) => {
    if (categoria && p.categoria !== categoria) return false;
    if (marca && p.marca !== marca) return false;
    if (soloDisponibles && p.stock <= 0) return false;
    if (precioMax !== null && precioMax !== '' && p.precio > Number(precioMax)) return false;
    if (t) {
      const base = `${p.nombre} ${p.marca} ${p.modelo} ${p.codigo} ${p.descripcion}`.toLowerCase();
      if (!base.includes(t)) return false;
    }
    return true;
  });
  const ordenes = {
    'precio-asc': (a, b) => a.precio - b.precio,
    'precio-desc': (a, b) => b.precio - a.precio,
    nombre: (a, b) => a.nombre.localeCompare(b.nombre, 'es'),
  };
  if (ordenes[orden]) res = [...res].sort(ordenes[orden]);
  return res;
}

function cuerpoProducto(datos) {
  return {
    codigo: String(datos.codigo || '').trim(),
    categoria: datos.categoria,
    nombre: datos.nombre.trim(),
    marca: datos.marca.trim(),
    modelo: datos.modelo.trim(),
    stock: Number(datos.stock),
    precio: Number(datos.precio),
    descripcion: datos.descripcion.trim(),
  };
}

export function crearProducto(datos) {
  lanzarSiHayErrores(validarProducto(datos, { esNuevo: true }), 'Datos de producto inválidos.');
  return api('/api/productos', { metodo: 'POST', cuerpo: cuerpoProducto(datos) });
}

export function actualizarProducto(codigo, datos) {
  lanzarSiHayErrores(validarProducto({ ...datos, codigo }, { esNuevo: false }), 'Datos de producto inválidos.');
  return api(`/api/productos/${encodeURIComponent(codigo)}`, { metodo: 'PUT', cuerpo: cuerpoProducto({ ...datos, codigo }) });
}

export function eliminarProducto(codigo) {
  return api(`/api/productos/${encodeURIComponent(codigo)}`, { metodo: 'DELETE' });
}

export function actualizarStock(codigo, stock) {
  const n = Number(stock);
  if (!Number.isInteger(n) || n < 0) throw new Error('El stock debe ser un entero mayor o igual a 0.');
  return api(`/api/productos/${encodeURIComponent(codigo)}/stock`, { metodo: 'PATCH', cuerpo: { stock: n } });
}
