import { describe, it, expect, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Carrito from '../pages/Carrito.jsx';
import Checkout from '../pages/Checkout.jsx';
import Inventario from '../pages/Inventario.jsx';
import GestionPedidos from '../pages/GestionPedidos.jsx';
import Reportes from '../pages/Reportes.jsx';
import { renderConApp } from './renderHelpers.jsx';
import { obtenerProducto, listarProductos } from '../services/productService.js';
import { crearPedido, listarPedidos } from '../services/orderService.js';

const itemCarrito = { codigo: 'GA005', nombre: 'Guitarra 3/4 Niños', categoria: 'Guitarras Acústicas', marca: 'Yamaha', precio: 79990, stock: 6, cantidad: 1 };

describe('Carrito y pedido (flujo del cliente)', () => {
  it('muestra el subtotal y permite quitar productos', async () => {
    renderConApp(<Carrito />, { ruta: '/carrito', path: '/carrito', sesion: 'cliente', carrito: [itemCarrito] });
    expect(screen.getByTestId('subtotal')).toHaveTextContent('$79.990');
    await userEvent.click(screen.getByRole('button', { name: 'Quitar Guitarra 3/4 Niños' }));
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
  });

  it('el checkout calcula el envío según el tipo de entrega', async () => {
    renderConApp(<Checkout />, { ruta: '/checkout', path: '/checkout', sesion: 'cliente', carrito: [itemCarrito] });
    expect(screen.getByTestId('envio')).toHaveTextContent('$5.990');
    await userEvent.click(screen.getByLabelText(/Retiro en tienda/));
    expect(screen.getByTestId('envio')).toHaveTextContent('Gratis');
    expect(screen.getByTestId('total')).toHaveTextContent('$79.990');
  });

  it('el checkout valida los datos de despacho antes de confirmar', async () => {
    renderConApp(<Checkout />, { ruta: '/checkout', path: '/checkout', sesion: 'cliente', carrito: [itemCarrito] });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(screen.getByText('Ingresa la dirección de despacho (calle y número).')).toBeInTheDocument();
    expect(screen.getByText('Ingresa el N° de operación del comprobante (6 a 20 letras o números).')).toBeInTheDocument();
    expect(listarPedidos()).toHaveLength(4); // no se creó ningún pedido
  });

  it('confirmar un pedido válido descuenta el stock y muestra el pedido creado', async () => {
    renderConApp(<Checkout />, {
      ruta: '/checkout',
      path: '/checkout',
      sesion: 'cliente',
      carrito: [itemCarrito],
      rutas: [{ path: '/pedido/:id', element: <div>Pedido creado</div> }],
    });
    await userEvent.click(screen.getByLabelText(/Retiro en tienda/));
    await userEvent.type(screen.getByLabelText('N° de operación del comprobante'), 'ABC12345');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Pedido creado')).toBeInTheDocument();
    expect(obtenerProducto('GA005').stock).toBe(5);
    expect(listarPedidos()).toHaveLength(5);
  });
});

describe('Inventario (vendedor y administrador)', () => {
  it('el vendedor actualiza el stock de un producto', async () => {
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'vendedor' });
    const form = screen.getByRole('form', { name: 'Actualizar stock de GA001' });
    const campo = within(form).getByLabelText('Nuevo stock de GA001');
    await userEvent.clear(campo);
    await userEvent.type(campo, '20');
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Stock de GA001 actualizado a 20.')).toBeInTheDocument();
    expect(obtenerProducto('GA001').stock).toBe(20);
  });

  it('rechaza un stock negativo con un mensaje claro', async () => {
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'vendedor' });
    const form = screen.getByRole('form', { name: 'Actualizar stock de GA001' });
    const campo = within(form).getByLabelText('Nuevo stock de GA001');
    await userEvent.clear(campo);
    await userEvent.type(campo, '-1');
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('Ingresa un entero mayor o igual a 0.')).toBeInTheDocument();
    expect(obtenerProducto('GA001').stock).toBe(8);
  });

  it('el vendedor no ve las acciones de editar ni eliminar productos', () => {
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'vendedor' });
    expect(screen.queryByRole('button', { name: 'Eliminar GA001' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Nuevo producto' })).not.toBeInTheDocument();
  });

  it('el administrador cancela la eliminación cuando no confirma (spy de window.confirm)', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar GA001' }));
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(listarProductos()).toHaveLength(51);
    confirmar.mockRestore();
  });

  it('el administrador elimina un producto al confirmar', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar GA001' }));
    expect(await screen.findByText('Producto GA001 eliminado.')).toBeInTheDocument();
    expect(obtenerProducto('GA001')).toBeNull();
    confirmar.mockRestore();
  });

  it('el administrador crea un producto nuevo con el formulario validado', async () => {
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(screen.getByRole('button', { name: '+ Nuevo producto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Crear producto' }));
    expect(screen.getByText('El código debe tener 2 letras mayúsculas y 3 números, ej: GA006.')).toBeInTheDocument();

    const form = screen.getByRole('form', { name: 'Nuevo producto' });
    await userEvent.type(within(form).getByLabelText('Código'), 'AC011');
    await userEvent.type(within(form).getByLabelText('Nombre'), 'Correa para guitarra');
    await userEvent.selectOptions(within(form).getByLabelText('Categoría'), 'Accesorios');
    await userEvent.type(within(form).getByLabelText('Marca'), 'Fender');
    await userEvent.type(within(form).getByLabelText('Modelo'), 'Strap 2');
    await userEvent.type(within(form).getByLabelText('Stock'), '10');
    await userEvent.type(within(form).getByLabelText('Precio (CLP)'), '19990');
    await userEvent.type(within(form).getByLabelText('Descripción'), 'Correa ajustable de nailon.');
    await userEvent.click(screen.getByRole('button', { name: 'Crear producto' }));
    expect(await screen.findByText('Producto AC011 creado.')).toBeInTheDocument();
    expect(obtenerProducto('AC011').precio).toBe(19990);
  });
});

describe('Gestión de pedidos y reportes', () => {
  it('el vendedor avanza un pedido de retiro a Despachado', async () => {
    renderConApp(<GestionPedidos />, { ruta: '/gestion/pedidos', path: '/gestion/pedidos', sesion: 'vendedor' });
    await userEvent.click(screen.getByRole('button', { name: 'Marcar como despachado' }));
    expect(listarPedidos().find((p) => p.id === 'PV-0004').estado).toBe('Despachado');
  });

  it('un despacho exige número de seguimiento al marcarlo como despachado', async () => {
    const cliente = { id: 3 };
    crearPedido({
      usuario: cliente,
      items: [{ codigo: 'GA005', nombre: 'Guitarra 3/4 Niños', categoria: 'Guitarras Acústicas', precio: 79990, cantidad: 1 }],
      datos: {
        nombre: 'Cliente Demo', email: 'cliente@sonidovivo.cl', telefono: '+56 9 3333 3333', tipoEntrega: 'despacho',
        direccion: 'Calle 123', comuna: 'Viña del Mar', region: 'Valparaíso', courier: 'Starken', metodoPago: 'transferencia', nroOperacion: 'OP123456',
      },
    });
    renderConApp(<GestionPedidos />, { ruta: '/gestion/pedidos', path: '/gestion/pedidos', sesion: 'vendedor' });
    const botones = screen.getAllByRole('button', { name: 'Marcar como despachado' });
    await userEvent.click(botones[0]); // PV-0005 es el pedido más reciente
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresa el número de seguimiento');
  });

  it('el reporte de ventas muestra el total y la cantidad de pedidos del período', () => {
    renderConApp(<Reportes />, { ruta: '/admin/reportes', path: '/admin/reportes', sesion: 'admin' });
    expect(screen.getByTestId('cant-pedidos')).toHaveTextContent('4');
    const total = listarPedidos().reduce((acc, p) => acc + p.total, 0);
    expect(total).toBeGreaterThan(0);
    expect(screen.getByTestId('total-ventas')).toHaveTextContent('$');
  });
});
