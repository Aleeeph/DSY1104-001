import { vi } from 'vitest';
import { PRODUCTOS_SEED, CATEGORIAS_SEED } from './fixtures/productos.seed.js';
import { subtotal, calcularEnvio } from '../utils/cart.js';

// API REST simulada en memoria para las pruebas del frontend. Reemplaza a fetch y responde
// con los mismos contratos del backend (rutas, códigos HTTP y formato de error).

export const USUARIOS_DEMO = {
  admin: { id: 1, nombre: 'Dueño Sonido Vivo', email: 'admin@sonidovivo.cl', telefono: '+56 9 1111 1111', rol: 'Administrador', activo: true },
  vendedor: { id: 2, nombre: 'Vendedor Demo', email: 'vendedor@sonidovivo.cl', telefono: '+56 9 2222 2222', rol: 'Vendedor', activo: true },
  cliente: { id: 3, nombre: 'Cliente Demo', email: 'cliente@sonidovivo.cl', telefono: '+56 9 3333 3333', rol: 'Cliente', activo: true },
};
const CLAVES = { 'admin@sonidovivo.cl': 'Admin123', 'vendedor@sonidovivo.cl': 'Vendedor123', 'cliente@sonidovivo.cl': 'Cliente123' };
const ESTADOS = ['En preparación', 'Despachado', 'Entregado'];

const base64url = (objeto) => btoa(JSON.stringify(objeto)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/** Crea un JWT de prueba (la firma no se verifica en el frontend). */
export function crearToken({ id = 3, rol = 'Cliente', exp = Math.floor(Date.now() / 1000) + 3600 } = {}) {
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: String(id), rol, exp })}.firma`;
}

function diasAtras(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

function crearPedidoSeed(id, dias, lineas, tipo, estado, tracking, courier) {
  const items = lineas.map(([codigo, cantidad]) => {
    const p = PRODUCTOS_SEED.find((x) => x.codigo === codigo);
    return { codigo, nombre: p.nombre, categoria: p.categoria, precio: p.precio, cantidad };
  });
  const sub = subtotal(items);
  const envio = calcularEnvio(sub, tipo);
  const historial = [{ estado: 'En preparación', fecha: diasAtras(dias) }];
  if (estado !== 'En preparación') historial.push({ estado: 'Despachado', fecha: diasAtras(dias - 1) });
  if (estado === 'Entregado') historial.push({ estado: 'Entregado', fecha: diasAtras(Math.max(dias - 3, 0)) });
  return {
    id, usuarioId: 3, clienteNombre: 'Cliente Demo', clienteEmail: 'cliente@sonidovivo.cl', clienteTelefono: '+56 9 3333 3333',
    items, subtotal: sub, envio, total: sub + envio, tipoEntrega: tipo,
    direccion: tipo === 'despacho' ? 'Av. Los Carrera 1234' : '', comuna: tipo === 'despacho' ? 'Concepción' : '',
    region: tipo === 'despacho' ? 'Biobío' : '', courier: courier || '', metodoPago: 'transferencia', nroOperacion: 'OP107919',
    estado, tracking: tracking || '', historial, fecha: diasAtras(dias),
  };
}

function pedidosSeed() {
  return [
    crearPedidoSeed('PV-0001', 20, [['GA001', 1], ['AC001', 2]], 'despacho', 'Entregado', 'STK458812', 'Starken'),
    crearPedidoSeed('PV-0002', 9, [['MI001', 2]], 'retiro', 'Entregado'),
    crearPedidoSeed('PV-0003', 3, [['PE001', 1], ['AC007', 1]], 'despacho', 'Despachado', 'CHX771203', 'Chilexpress'),
    crearPedidoSeed('PV-0004', 1, [['AM001', 1]], 'retiro', 'En preparación'),
  ];
}

/** Agrega un pedido por despacho en preparación (PV-0005) al estado de la API simulada. */
export function agregarPedidoDespacho(estado) {
  const pedido = crearPedidoSeed('PV-0005', 0, [['GA005', 1]], 'despacho', 'En preparación', '', 'Starken');
  estado.pedidos.push(pedido);
  return pedido;
}

const respuesta = (estado, cuerpo) => ({ ok: estado < 400, status: estado, json: async () => cuerpo });
const error = (estado, mensaje, errores = {}) => respuesta(estado, { estado, mensaje, errores });

/**
 * Instala la API simulada como fetch global. Devuelve { estado, fetch }.
 * estado.rechazarToken = true hace que cualquier solicitud con token responda 401 (sesión vencida).
 */
export function instalarApiFalsa() {
  const estado = {
    productos: PRODUCTOS_SEED.map((p) => ({ ...p })),
    categorias: CATEGORIAS_SEED.map((c) => c.nombre),
    usuarios: Object.values(USUARIOS_DEMO).map((u) => ({ ...u })),
    pedidos: pedidosSeed(),
    rechazarToken: false,
  };

  const usuarioDe = (init) => {
    const encabezado = init.headers?.Authorization;
    if (!encabezado) return null;
    const payload = JSON.parse(atob(encabezado.slice(7).split('.')[1]));
    return estado.usuarios.find((u) => u.id === Number(payload.sub)) || null;
  };

  const manejador = vi.fn(async (url, init = {}) => {
    const { pathname, searchParams } = new URL(url);
    const metodo = init.method || 'GET';
    const cuerpo = init.body ? JSON.parse(init.body) : {};
    const ruta = pathname.replace(/^\/api/, '');
    const publica = ruta === '/auth/login' || ruta === '/auth/registro';

    let actual = null;
    if (!publica) {
      actual = estado.rechazarToken ? null : usuarioDe(init);
      if (!actual || !actual.activo) return error(401, 'La sesión expiró. Inicia sesión nuevamente.');
    }
    const exige = (...roles) => (roles.includes(actual.rol) ? null : error(403, 'No tienes permisos para realizar esta acción.'));

    if (ruta === '/auth/login' && metodo === 'POST') {
      const usuario = estado.usuarios.find((u) => u.email === cuerpo.email.toLowerCase());
      if (!usuario || CLAVES[usuario.email] !== cuerpo.password) return error(401, 'Correo o contraseña incorrectos.');
      if (!usuario.activo) return error(403, 'Tu cuenta está desactivada. Contacta al administrador.');
      return respuesta(200, { token: crearToken({ id: usuario.id, rol: usuario.rol }), tipo: 'Bearer', usuario });
    }
    if (ruta === '/auth/registro' && metodo === 'POST') {
      if (estado.usuarios.some((u) => u.email === cuerpo.email.toLowerCase())) {
        return error(409, 'Ya existe un usuario con ese correo.', { email: 'Ya existe un usuario con ese correo.' });
      }
      const nuevo = { id: estado.usuarios.length + 1, nombre: cuerpo.nombre, email: cuerpo.email.toLowerCase(), telefono: cuerpo.telefono, rol: 'Cliente', activo: true };
      estado.usuarios.push(nuevo);
      return respuesta(201, { token: crearToken({ id: nuevo.id, rol: 'Cliente' }), tipo: 'Bearer', usuario: nuevo });
    }
    if (ruta === '/auth/me') return respuesta(200, actual);

    if (ruta === '/categorias') return respuesta(200, estado.categorias.map((nombre, i) => ({ id: i + 1, nombre })));
    if (ruta === '/productos' && metodo === 'GET') return respuesta(200, estado.productos);
    if (ruta === '/productos' && metodo === 'POST') {
      const prohibido = exige('Administrador');
      if (prohibido) return prohibido;
      if (estado.productos.some((p) => p.codigo === cuerpo.codigo)) return error(409, 'Ya existe un producto con ese código.', { codigo: 'Ya existe un producto con ese código.' });
      estado.productos.push({ ...cuerpo });
      return respuesta(201, cuerpo);
    }
    let m = ruta.match(/^\/productos\/([^/]+)$/);
    if (m) {
      const producto = estado.productos.find((p) => p.codigo === m[1]);
      if (!producto) return error(404, 'El producto no existe.');
      if (metodo === 'GET') return respuesta(200, producto);
      const prohibido = exige('Administrador');
      if (prohibido) return prohibido;
      if (metodo === 'PUT') return respuesta(200, Object.assign(producto, cuerpo));
      if (metodo === 'DELETE') {
        estado.productos = estado.productos.filter((p) => p.codigo !== m[1]);
        return respuesta(204, null);
      }
    }
    m = ruta.match(/^\/productos\/([^/]+)\/stock$/);
    if (m && metodo === 'PATCH') {
      const prohibido = exige('Administrador', 'Vendedor');
      if (prohibido) return prohibido;
      const producto = estado.productos.find((p) => p.codigo === m[1]);
      if (!producto) return error(404, 'El producto no existe.');
      producto.stock = cuerpo.stock;
      return respuesta(200, producto);
    }

    if (ruta === '/pedidos' && metodo === 'GET') return exige('Administrador', 'Vendedor') || respuesta(200, estado.pedidos);
    if (ruta === '/pedidos/mis') return exige('Cliente') || respuesta(200, estado.pedidos.filter((p) => p.usuarioId === actual.id));
    if (ruta === '/pedidos' && metodo === 'POST') {
      const prohibido = exige('Cliente');
      if (prohibido) return prohibido;
      const items = [];
      for (const linea of cuerpo.items) {
        const p = estado.productos.find((x) => x.codigo === linea.codigo);
        if (!p || p.stock < linea.cantidad) return error(409, `Stock insuficiente para "${p?.nombre ?? linea.codigo}": quedan ${p?.stock ?? 0} unidad(es).`);
        items.push({ codigo: p.codigo, nombre: p.nombre, categoria: p.categoria, precio: p.precio, cantidad: linea.cantidad });
      }
      items.forEach((i) => { estado.productos.find((p) => p.codigo === i.codigo).stock -= i.cantidad; });
      const sub = subtotal(items);
      const envio = calcularEnvio(sub, cuerpo.tipoEntrega);
      const fecha = new Date().toISOString();
      const pedido = {
        ...cuerpo, id: `PV-${String(estado.pedidos.length + 1).padStart(4, '0')}`, usuarioId: actual.id,
        clienteNombre: cuerpo.nombre, clienteEmail: cuerpo.email, clienteTelefono: cuerpo.telefono,
        items, subtotal: sub, envio, total: sub + envio, estado: 'En preparación', tracking: '',
        historial: [{ estado: 'En preparación', fecha }], fecha,
      };
      estado.pedidos.push(pedido);
      return respuesta(201, pedido);
    }
    m = ruta.match(/^\/pedidos\/([^/]+)$/);
    if (m && metodo === 'GET') {
      const pedido = estado.pedidos.find((p) => p.id === m[1]);
      if (!pedido) return error(404, `No encontramos el pedido ${m[1]}.`);
      if (actual.rol === 'Cliente' && pedido.usuarioId !== actual.id) return error(403, 'No tienes permiso para ver este pedido.');
      return respuesta(200, pedido);
    }
    m = ruta.match(/^\/pedidos\/([^/]+)\/estado$/);
    if (m && metodo === 'PATCH') {
      const prohibido = exige('Administrador', 'Vendedor');
      if (prohibido) return prohibido;
      const pedido = estado.pedidos.find((p) => p.id === m[1]);
      if (!pedido) return error(404, `No encontramos el pedido ${m[1]}.`);
      if (ESTADOS.indexOf(cuerpo.estado) !== ESTADOS.indexOf(pedido.estado) + 1) {
        return error(409, `Solo se puede pasar de "${pedido.estado}" al estado siguiente.`);
      }
      if (cuerpo.estado === 'Despachado' && pedido.tipoEntrega === 'despacho') {
        if (String(cuerpo.tracking).length < 5) return error(400, 'Ingresa el número de seguimiento del courier (mínimo 5 caracteres).');
        pedido.tracking = cuerpo.tracking;
      }
      pedido.estado = cuerpo.estado;
      pedido.historial.push({ estado: cuerpo.estado, fecha: new Date().toISOString() });
      return respuesta(200, pedido);
    }

    if (ruta === '/reportes/ventas') {
      const prohibido = exige('Administrador');
      if (prohibido) return prohibido;
      const desde = searchParams.get('desde') || '0000-01-01';
      const hasta = searchParams.get('hasta') || '9999-12-31';
      const filtrados = estado.pedidos.filter((p) => p.fecha.slice(0, 10) >= desde && p.fecha.slice(0, 10) <= hasta);
      const totalVentas = filtrados.reduce((a, p) => a + p.total, 0);
      const porCategoria = {};
      const porProducto = {};
      filtrados.forEach((p) => p.items.forEach((i) => {
        porCategoria[i.categoria] = (porCategoria[i.categoria] || 0) + i.precio * i.cantidad;
        const acc = porProducto[i.codigo] || { codigo: i.codigo, nombre: i.nombre, unidades: 0, monto: 0 };
        acc.unidades += i.cantidad;
        acc.monto += i.precio * i.cantidad;
        porProducto[i.codigo] = acc;
      }));
      return respuesta(200, {
        cantidadPedidos: filtrados.length, totalVentas,
        ticketPromedio: filtrados.length ? Math.round(totalVentas / filtrados.length) : 0,
        porCategoria: Object.entries(porCategoria).map(([categoria, monto]) => ({ categoria, monto })),
        topProductos: Object.values(porProducto).sort((a, b) => b.unidades - a.unidades).slice(0, 5),
      });
    }

    if (ruta.startsWith('/usuarios')) {
      const prohibido = exige('Administrador');
      if (prohibido) return prohibido;
      if (ruta === '/usuarios' && metodo === 'GET') return respuesta(200, estado.usuarios);
      m = ruta.match(/^\/usuarios\/(\d+)\/estado$/);
      if (m && metodo === 'PATCH') {
        const usuario = estado.usuarios.find((u) => u.id === Number(m[1]));
        if (!cuerpo.activo && usuario.rol === 'Administrador') return error(409, 'No se puede desactivar al único administrador activo.');
        usuario.activo = cuerpo.activo;
        return respuesta(200, usuario);
      }
    }
    return error(404, 'Ruta no encontrada.');
  });

  vi.stubGlobal('fetch', manejador);
  return { estado, fetch: manejador };
}
