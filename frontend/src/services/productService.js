import { PRODUCTOS_SEED, CATEGORIAS_SEED } from '../data/productos.seed.js';
import { leer, guardar } from '../utils/storage.js';
import { validarProducto } from '../utils/validators.js';

const CLAVE = 'sv_productos';
export const UMBRAL_STOCK_BAJO = 3;

export function listarProductos() {
  let productos = leer(CLAVE, null);
  if (!productos) {
    productos = PRODUCTOS_SEED.map((p) => ({ ...p }));
    guardar(CLAVE, productos);
  }
  return productos;
}

export function listarCategorias() {
  return CATEGORIAS_SEED.map((c) => c.nombre);
}

export function obtenerProducto(codigo) {
  return listarProductos().find((p) => p.codigo === codigo) || null;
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

export function crearProducto(datos) {
  const errores = validarProducto(datos, { esNuevo: true });
  if (Object.keys(errores).length) throw Object.assign(new Error('Datos de producto inválidos.'), { errores });
  const productos = listarProductos();
  const codigo = datos.codigo.trim();
  if (productos.some((p) => p.codigo === codigo)) {
    throw Object.assign(new Error('Ya existe un producto con ese código.'), { errores: { codigo: 'Ya existe un producto con ese código.' } });
  }
  const nuevo = {
    codigo,
    categoria: datos.categoria,
    nombre: datos.nombre.trim(),
    marca: datos.marca.trim(),
    modelo: datos.modelo.trim(),
    stock: Number(datos.stock),
    precio: Number(datos.precio),
    descripcion: datos.descripcion.trim(),
  };
  guardar(CLAVE, [...productos, nuevo]);
  return nuevo;
}

export function actualizarProducto(codigo, datos) {
  const errores = validarProducto({ ...datos, codigo }, { esNuevo: false });
  if (Object.keys(errores).length) throw Object.assign(new Error('Datos de producto inválidos.'), { errores });
  const productos = listarProductos();
  if (!productos.some((p) => p.codigo === codigo)) throw new Error('El producto no existe.');
  let actualizado = null;
  const lista = productos.map((p) => {
    if (p.codigo !== codigo) return p;
    actualizado = {
      ...p,
      categoria: datos.categoria,
      nombre: datos.nombre.trim(),
      marca: datos.marca.trim(),
      modelo: datos.modelo.trim(),
      stock: Number(datos.stock),
      precio: Number(datos.precio),
      descripcion: datos.descripcion.trim(),
    };
    return actualizado;
  });
  guardar(CLAVE, lista);
  return actualizado;
}

export function eliminarProducto(codigo) {
  const productos = listarProductos();
  if (!productos.some((p) => p.codigo === codigo)) throw new Error('El producto no existe.');
  guardar(CLAVE, productos.filter((p) => p.codigo !== codigo));
}

export function actualizarStock(codigo, stock) {
  const n = Number(stock);
  if (!Number.isInteger(n) || n < 0) throw new Error('El stock debe ser un entero mayor o igual a 0.');
  const productos = listarProductos();
  if (!productos.some((p) => p.codigo === codigo)) throw new Error('El producto no existe.');
  guardar(CLAVE, productos.map((p) => (p.codigo === codigo ? { ...p, stock: n } : p)));
}

/** Descuenta stock de varios productos de forma atómica: si alguno no alcanza, no descuenta ninguno. */
export function descontarStock(items) {
  const productos = listarProductos();
  for (const it of items) {
    const p = productos.find((x) => x.codigo === it.codigo);
    if (!p) throw new Error(`El producto ${it.nombre || it.codigo} ya no existe.`);
    if (p.stock < it.cantidad) {
      throw new Error(`Stock insuficiente para "${p.nombre}": quedan ${p.stock} unidad(es).`);
    }
  }
  guardar(
    CLAVE,
    productos.map((p) => {
      const it = items.find((x) => x.codigo === p.codigo);
      return it ? { ...p, stock: p.stock - it.cantidad } : p;
    })
  );
}
