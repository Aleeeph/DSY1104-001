import { describe, it, expect, beforeEach } from 'vitest';
import { instalarApiFalsa, crearToken } from './fakeApi.js';
import { guardar } from '../utils/storage.js';
import { iniciarSesion, registrarCliente, leerSesion, guardarSesion, tokenVigente, decodificarToken } from '../services/authService.js';
import { listarProductos, listarCategorias, obtenerProducto, filtrarProductos, estadoStock, actualizarStock, crearProducto } from '../services/productService.js';
import { crearPedido, actualizarEstado, obtenerResumenVentas, listarMisPedidos } from '../services/orderService.js';
import { cambiarEstadoUsuario } from '../services/userService.js';

const datosPedido = {
  nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321', tipoEntrega: 'despacho',
  direccion: 'Calle 123', comuna: 'Viña del Mar', region: 'Valparaíso', courier: 'Starken', metodoPago: 'transferencia', nroOperacion: 'ABC12345',
};
const items = [{ codigo: 'GA005', nombre: 'Guitarra 3/4 Niños', categoria: 'Guitarras Acústicas', precio: 79990, cantidad: 2 }];

function sesionComo(rol, id) {
  guardar('sv_token', crearToken({ rol, id }));
}

describe('Servicios que consumen la API REST', () => {
  let fake;
  beforeEach(() => {
    fake = instalarApiFalsa();
  });

  it('carga el catálogo y las categorías desde la API', async () => {
    sesionComo('Cliente', 3);
    expect(await listarProductos()).toHaveLength(51);
    expect(await listarCategorias()).toHaveLength(10);
    expect((await obtenerProducto('GA001')).marca).toBe('Yamaha');
    await expect(obtenerProducto('XX999')).rejects.toMatchObject({ estado: 404 });
  });

  it('filtra productos por texto, categoría y disponibilidad', async () => {
    sesionComo('Cliente', 3);
    const productos = await listarProductos();
    expect(filtrarProductos(productos, { texto: 'shure' })).toHaveLength(2);
    expect(filtrarProductos(productos, { categoria: 'Micrófonos' })).toHaveLength(4);
    fake.estado.productos.find((p) => p.codigo === 'MI001').stock = 0;
    expect(filtrarProductos(await listarProductos(), { categoria: 'Micrófonos', soloDisponibles: true })).toHaveLength(3);
  });

  it('clasifica el stock en disponible, últimas unidades y agotado', () => {
    expect(estadoStock(10)).toBe('disponible');
    expect(estadoStock(3)).toBe('ultimas');
    expect(estadoStock(0)).toBe('agotado');
  });

  it('inicia sesión con credenciales válidas y rechaza las incorrectas', async () => {
    const sesion = await iniciarSesion({ email: 'vendedor@sonidovivo.cl', password: 'Vendedor123' });
    expect(sesion.usuario.rol).toBe('Vendedor');
    expect(sesion.usuario).not.toHaveProperty('passwordHash');
    expect(tokenVigente(sesion.token)).toBe(true);
    await expect(iniciarSesion({ email: 'vendedor@sonidovivo.cl', password: 'incorrecta1' })).rejects.toThrow('Correo o contraseña incorrectos.');
  });

  it('no llama a la API cuando el formulario de login es inválido', async () => {
    await expect(iniciarSesion({ email: '', password: '' })).rejects.toMatchObject({ errores: expect.any(Object) });
    expect(fake.fetch).not.toHaveBeenCalled();
  });

  it('el registro crea un Cliente y rechaza correos repetidos', async () => {
    const datos = { nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321', password: 'Clave1234', confirmar: 'Clave1234' };
    expect((await registrarCliente(datos)).usuario.rol).toBe('Cliente');
    await expect(registrarCliente(datos)).rejects.toMatchObject({ estado: 409, errores: { email: expect.any(String) } });
  });

  it('guarda y lee la sesión; descarta tokens vencidos', () => {
    const token = crearToken({ id: 3, rol: 'Cliente' });
    guardarSesion({ token, usuario: { id: 3, rol: 'Cliente' } });
    expect(leerSesion().usuario.id).toBe(3);
    guardarSesion({ token: crearToken({ exp: Math.floor(Date.now() / 1000) - 10 }), usuario: { id: 3, rol: 'Cliente' } });
    expect(leerSesion()).toBeNull();
    expect(localStorage.getItem('sv_token')).toBeNull();
  });

  it('decodifica el contenido del token', () => {
    expect(decodificarToken(crearToken({ id: 7, rol: 'Vendedor' }))).toMatchObject({ sub: '7', rol: 'Vendedor' });
    expect(decodificarToken('no-es-un-token')).toBeNull();
  });

  it('crear un pedido descuenta el stock y deja el estado En preparación', async () => {
    sesionComo('Cliente', 3);
    const antes = fake.estado.productos.find((p) => p.codigo === 'GA005').stock;
    const pedido = await crearPedido({ items, datos: datosPedido });
    expect(pedido.estado).toBe('En preparación');
    expect(pedido.total).toBe(79990 * 2);
    expect(fake.estado.productos.find((p) => p.codigo === 'GA005').stock).toBe(antes - 2);
    expect(await listarMisPedidos()).toHaveLength(5);
  });

  it('no permite vender más unidades que el stock disponible', async () => {
    sesionComo('Cliente', 3);
    await expect(crearPedido({ items: [{ ...items[0], cantidad: 99 }], datos: datosPedido })).rejects.toThrow(/Stock insuficiente/);
    expect(fake.estado.productos.find((p) => p.codigo === 'GA005').stock).toBe(6);
  });

  it('valida el pedido en el cliente antes de llamar a la API', async () => {
    sesionComo('Cliente', 3);
    await expect(crearPedido({ items, datos: { ...datosPedido, direccion: '' } })).rejects.toMatchObject({ errores: { direccion: expect.any(String) } });
    await expect(crearPedido({ items: [], datos: datosPedido })).rejects.toThrow('El carrito está vacío.');
    expect(fake.fetch).not.toHaveBeenCalled();
  });

  it('el estado del pedido avanza en orden y el despacho exige número de seguimiento', async () => {
    sesionComo('Cliente', 3);
    const pedido = await crearPedido({ items, datos: datosPedido });
    sesionComo('Vendedor', 2);
    await expect(actualizarEstado(pedido.id, 'Entregado')).rejects.toThrow(/estado siguiente/);
    await expect(actualizarEstado(pedido.id, 'Despachado', { tracking: '' })).rejects.toThrow(/seguimiento/);
    const despachado = await actualizarEstado(pedido.id, 'Despachado', { tracking: 'STK123456' });
    expect(despachado.tracking).toBe('STK123456');
    expect(despachado.historial).toHaveLength(2);
  });

  it('el vendedor actualiza stock y recibe 403 al crear productos', async () => {
    sesionComo('Vendedor', 2);
    await actualizarStock('GA001', 20);
    expect(fake.estado.productos.find((p) => p.codigo === 'GA001').stock).toBe(20);
    const nuevo = { codigo: 'AC011', categoria: 'Accesorios', nombre: 'Correa', marca: 'Fender', modelo: 'S2', stock: 1, precio: 5000, descripcion: 'Correa' };
    await expect(crearProducto(nuevo)).rejects.toMatchObject({ estado: 403 });
  });

  it('obtiene el resumen de ventas con el rango de fechas en la consulta', async () => {
    sesionComo('Administrador', 1);
    const todo = await obtenerResumenVentas({ desde: '2000-01-01', hasta: '2999-12-31' });
    expect(todo.cantidadPedidos).toBe(4);
    expect(fake.fetch.mock.calls.at(-1)[0]).toContain('/api/reportes/ventas?desde=2000-01-01&hasta=2999-12-31');
    expect((await obtenerResumenVentas({ desde: '2000-01-01', hasta: '2000-01-02' })).cantidadPedidos).toBe(0);
  });

  it('el backend impide desactivar al único administrador', async () => {
    sesionComo('Administrador', 1);
    await expect(cambiarEstadoUsuario(1, false)).rejects.toThrow('No se puede desactivar al único administrador activo.');
  });
});
