import { describe, it, expect, vi } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Carrito from '../pages/Carrito.jsx';
import Checkout from '../pages/Checkout.jsx';
import Inventario from '../pages/Inventario.jsx';
import GestionPedidos from '../pages/GestionPedidos.jsx';
import Reportes from '../pages/Reportes.jsx';
import PedidoDetalle from '../pages/PedidoDetalle.jsx';
import Usuarios from '../pages/Usuarios.jsx';
import { renderConApp } from './renderHelpers.jsx';
import { instalarApiFalsa, agregarPedidoDespacho } from './fakeApi.js';

const itemCarrito = { codigo: 'GA005', nombre: 'Guitarra 3/4 Niños', categoria: 'Guitarras Acústicas', marca: 'Yamaha', precio: 79990, stock: 6, cantidad: 1 };
const stockDe = (api, codigo) => api.estado.productos.find((p) => p.codigo === codigo)?.stock;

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
    const { api } = renderConApp(<Checkout />, { ruta: '/checkout', path: '/checkout', sesion: 'cliente', carrito: [itemCarrito] });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(screen.getByText('Ingresa la dirección de despacho (calle y número).')).toBeInTheDocument();
    expect(screen.getByText('Ingresa el N° de operación del comprobante (6 a 20 letras o números).')).toBeInTheDocument();
    expect(api.estado.pedidos).toHaveLength(4); // no se creó ningún pedido
  });

  it('confirmar un pedido válido descuenta el stock y muestra el pedido creado', async () => {
    const { api } = renderConApp(<Checkout />, {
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
    expect(stockDe(api, 'GA005')).toBe(5);
    expect(api.estado.pedidos).toHaveLength(5);
  });

  it('muestra el error del backend cuando el stock cambió antes de confirmar', async () => {
    const api = instalarApiFalsa();
    api.estado.productos.find((p) => p.codigo === 'GA005').stock = 0;
    renderConApp(<Checkout />, { ruta: '/checkout', path: '/checkout', sesion: 'cliente', carrito: [itemCarrito], api });
    await userEvent.click(screen.getByLabelText(/Retiro en tienda/));
    await userEvent.type(screen.getByLabelText('N° de operación del comprobante'), 'ABC12345');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText(/Stock insuficiente/)).toBeInTheDocument();
    expect(api.estado.pedidos).toHaveLength(4);
  });
});

describe('Detalle de pedido y control de acceso a datos', () => {
  it('el cliente ve el detalle de su propio pedido', async () => {
    renderConApp(<PedidoDetalle />, { ruta: '/pedido/PV-0001', path: '/pedido/:id', sesion: 'cliente' });
    expect(await screen.findByRole('heading', { name: /Pedido PV-0001/ })).toBeInTheDocument();
  });

  it('el cliente recibe el aviso del backend al abrir un pedido de otro cliente', async () => {
    const api = instalarApiFalsa();
    api.estado.pedidos[0].usuarioId = 99;
    renderConApp(<PedidoDetalle />, { ruta: '/pedido/PV-0001', path: '/pedido/:id', sesion: 'cliente', api });
    expect(await screen.findByText('No tienes permiso para ver este pedido.')).toBeInTheDocument();
  });
});

describe('Inventario (vendedor y administrador)', () => {
  it('el vendedor actualiza el stock de un producto', async () => {
    const { api } = renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'vendedor' });
    const form = await screen.findByRole('form', { name: 'Actualizar stock de GA001' });
    const campo = within(form).getByLabelText('Nuevo stock de GA001');
    await userEvent.clear(campo);
    await userEvent.type(campo, '20');
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Stock de GA001 actualizado a 20.')).toBeInTheDocument();
    expect(stockDe(api, 'GA001')).toBe(20);
  });

  it('rechaza un stock negativo con un mensaje claro', async () => {
    const { api } = renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'vendedor' });
    const form = await screen.findByRole('form', { name: 'Actualizar stock de GA001' });
    const campo = within(form).getByLabelText('Nuevo stock de GA001');
    await userEvent.clear(campo);
    await userEvent.type(campo, '-1');
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(screen.getByText('Ingresa un entero mayor o igual a 0.')).toBeInTheDocument();
    expect(stockDe(api, 'GA001')).toBe(8);
  });

  it('el vendedor no ve las acciones de editar ni eliminar productos', async () => {
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'vendedor' });
    await screen.findByRole('form', { name: 'Actualizar stock de GA001' });
    expect(screen.queryByRole('button', { name: 'Eliminar GA001' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Nuevo producto' })).not.toBeInTheDocument();
  });

  it('el administrador cancela la eliminación cuando no confirma (spy de window.confirm)', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { api } = renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar GA001' }));
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(api.estado.productos).toHaveLength(51);
    confirmar.mockRestore();
  });

  it('el administrador elimina un producto al confirmar', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { api } = renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar GA001' }));
    expect(await screen.findByText('Producto GA001 eliminado.')).toBeInTheDocument();
    expect(stockDe(api, 'GA001')).toBeUndefined();
    confirmar.mockRestore();
  });

  it('el administrador crea un producto nuevo con el formulario validado', async () => {
    const { api } = renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(await screen.findByRole('button', { name: '+ Nuevo producto' }));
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
    expect(api.estado.productos.find((p) => p.codigo === 'AC011').precio).toBe(19990);
  });

  it('muestra el error del backend cuando el código ya existe', async () => {
    renderConApp(<Inventario />, { ruta: '/gestion/inventario', path: '/gestion/inventario', sesion: 'admin' });
    await userEvent.click(await screen.findByRole('button', { name: '+ Nuevo producto' }));
    const form = screen.getByRole('form', { name: 'Nuevo producto' });
    await userEvent.type(within(form).getByLabelText('Código'), 'GA001');
    await userEvent.type(within(form).getByLabelText('Nombre'), 'Guitarra repetida');
    await userEvent.selectOptions(within(form).getByLabelText('Categoría'), 'Accesorios');
    await userEvent.type(within(form).getByLabelText('Marca'), 'Yamaha');
    await userEvent.type(within(form).getByLabelText('Modelo'), 'X1');
    await userEvent.type(within(form).getByLabelText('Stock'), '1');
    await userEvent.type(within(form).getByLabelText('Precio (CLP)'), '1000');
    await userEvent.type(within(form).getByLabelText('Descripción'), 'Prueba');
    await userEvent.click(screen.getByRole('button', { name: 'Crear producto' }));
    expect(await screen.findByText('Ya existe un producto con ese código.')).toBeInTheDocument();
  });
});

describe('Gestión de pedidos, usuarios y reportes', () => {
  it('el vendedor avanza un pedido de retiro a Despachado', async () => {
    const { api } = renderConApp(<GestionPedidos />, { ruta: '/gestion/pedidos', path: '/gestion/pedidos', sesion: 'vendedor' });
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar como despachado' }));
    await waitFor(() => expect(api.estado.pedidos.find((p) => p.id === 'PV-0004').estado).toBe('Despachado'));
  });

  it('un despacho exige número de seguimiento al marcarlo como despachado', async () => {
    const api = instalarApiFalsa();
    agregarPedidoDespacho(api.estado);
    renderConApp(<GestionPedidos />, { ruta: '/gestion/pedidos', path: '/gestion/pedidos', sesion: 'vendedor', api });
    const botones = await screen.findAllByRole('button', { name: 'Marcar como despachado' });
    await userEvent.click(botones[0]); // PV-0005 es el pedido más reciente
    expect(await screen.findByRole('alert')).toHaveTextContent('Ingresa el número de seguimiento');
  });

  it('el reporte de ventas muestra el total y la cantidad de pedidos del período', async () => {
    renderConApp(<Reportes />, { ruta: '/admin/reportes', path: '/admin/reportes', sesion: 'admin' });
    expect(await screen.findByTestId('cant-pedidos')).toHaveTextContent('4');
    expect(screen.getByTestId('total-ventas')).toHaveTextContent('$');
  });

  it('el administrador ve el listado de usuarios', async () => {
    renderConApp(<Usuarios />, { ruta: '/admin/usuarios', path: '/admin/usuarios', sesion: 'admin' });
    expect(await screen.findByText('Vendedor Demo')).toBeInTheDocument();
    expect(screen.getByText('cliente@sonidovivo.cl')).toBeInTheDocument();
  });

  it('la vista de usuarios muestra el rechazo del backend si el rol no corresponde', async () => {
    renderConApp(<Usuarios />, { ruta: '/admin/usuarios', path: '/admin/usuarios', sesion: 'vendedor' });
    expect(await screen.findByText('No tienes permisos para realizar esta acción.')).toBeInTheDocument();
  });
});
