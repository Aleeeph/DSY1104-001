import { describe, it, expect } from 'vitest';
import { iniciarSesion, registrarCliente, obtenerSesion, cerrarSesion } from '../services/authService.js';
import { listarProductos, obtenerProducto, filtrarProductos, estadoStock, actualizarStock } from '../services/productService.js';
import { crearPedido, actualizarEstado, resumenVentas, listarPedidos } from '../services/orderService.js';
import { cambiarEstadoUsuario } from '../services/userService.js';

const datosPedido = {
  nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321', tipoEntrega: 'despacho',
  direccion: 'Calle 123', comuna: 'Viña del Mar', region: 'Valparaíso', courier: 'Starken', metodoPago: 'transferencia', nroOperacion: 'ABC12345',
};
const itemGuitarra = () => {
  const p = obtenerProducto('GA005');
  return { codigo: p.codigo, nombre: p.nombre, categoria: p.categoria, precio: p.precio, cantidad: 2 };
};

describe('Servicios (fuente de datos simulada)', () => {
  it('carga el catálogo completo desde los datos del Excel', () => {
    expect(listarProductos()).toHaveLength(51);
    expect(obtenerProducto('GA001').marca).toBe('Yamaha');
  });

  it('filtra productos por texto, categoría y disponibilidad', () => {
    const productos = listarProductos();
    expect(filtrarProductos(productos, { texto: 'shure' })).toHaveLength(2);
    expect(filtrarProductos(productos, { categoria: 'Micrófonos' })).toHaveLength(4);
    actualizarStock('MI001', 0);
    expect(filtrarProductos(listarProductos(), { categoria: 'Micrófonos', soloDisponibles: true })).toHaveLength(3);
  });

  it('clasifica el stock en disponible, últimas unidades y agotado', () => {
    expect(estadoStock(10)).toBe('disponible');
    expect(estadoStock(3)).toBe('ultimas');
    expect(estadoStock(0)).toBe('agotado');
  });

  it('inicia sesión con credenciales válidas y rechaza las incorrectas', () => {
    const usuario = iniciarSesion({ email: 'vendedor@sonidovivo.cl', password: 'Vendedor123' });
    expect(usuario.rol).toBe('Vendedor');
    expect(usuario).not.toHaveProperty('passHash');
    expect(obtenerSesion().email).toBe('vendedor@sonidovivo.cl');
    cerrarSesion();
    expect(obtenerSesion()).toBeNull();
    expect(() => iniciarSesion({ email: 'vendedor@sonidovivo.cl', password: 'incorrecta1' })).toThrow('Correo o contraseña incorrectos.');
  });

  it('el registro público crea siempre un usuario con rol Cliente y no permite correos repetidos', () => {
    const datos = { nombre: 'Ana Pérez', email: 'ana@mail.cl', telefono: '+56 9 8765 4321', password: 'Clave1234', confirmar: 'Clave1234' };
    expect(registrarCliente(datos).rol).toBe('Cliente');
    expect(() => registrarCliente(datos)).toThrow('Ya existe un usuario con ese correo.');
  });

  it('crear un pedido descuenta el stock automáticamente y deja el estado En preparación', () => {
    const usuario = iniciarSesion({ email: 'cliente@sonidovivo.cl', password: 'Cliente123' });
    const stockAntes = obtenerProducto('GA005').stock;
    const pedido = crearPedido({ usuario, items: [itemGuitarra()], datos: datosPedido });
    expect(pedido.estado).toBe('En preparación');
    expect(pedido.total).toBe(79990 * 2 + 0); // sobre $150.000 el despacho es gratis
    expect(obtenerProducto('GA005').stock).toBe(stockAntes - 2);
  });

  it('no permite vender más unidades que el stock disponible', () => {
    const usuario = iniciarSesion({ email: 'cliente@sonidovivo.cl', password: 'Cliente123' });
    const item = { ...itemGuitarra(), cantidad: 99 };
    expect(() => crearPedido({ usuario, items: [item], datos: datosPedido })).toThrow(/Stock insuficiente/);
    expect(obtenerProducto('GA005').stock).toBe(6);
  });

  it('el estado del pedido avanza en orden y el despacho exige número de seguimiento', () => {
    const usuario = iniciarSesion({ email: 'cliente@sonidovivo.cl', password: 'Cliente123' });
    const pedido = crearPedido({ usuario, items: [itemGuitarra()], datos: datosPedido });
    expect(() => actualizarEstado(pedido.id, 'Entregado')).toThrow(/estado siguiente/);
    expect(() => actualizarEstado(pedido.id, 'Despachado', { tracking: '' })).toThrow(/seguimiento/);
    const despachado = actualizarEstado(pedido.id, 'Despachado', { tracking: 'STK123456' });
    expect(despachado.tracking).toBe('STK123456');
    expect(despachado.historial).toHaveLength(2);
  });

  it('resume las ventas por período, categoría y producto', () => {
    const pedidos = listarPedidos();
    const todo = resumenVentas(pedidos, '2000-01-01', '2999-12-31');
    expect(todo.cantidadPedidos).toBe(4);
    expect(todo.totalVentas).toBe(pedidos.reduce((a, p) => a + p.total, 0));
    expect(todo.topProductos[0].unidades).toBeGreaterThanOrEqual(2);
    expect(resumenVentas(pedidos, '2000-01-01', '2000-01-02').cantidadPedidos).toBe(0);
  });

  it('no permite desactivar al único administrador activo', () => {
    expect(() => cambiarEstadoUsuario(1, false)).toThrow('No se puede desactivar al único administrador activo.');
  });
});
