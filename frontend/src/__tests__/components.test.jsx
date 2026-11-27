import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import StockBadge from '../components/StockBadge.jsx';
import FormField from '../components/FormField.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Header from '../components/Header.jsx';
import { renderConApp } from './renderHelpers.jsx';

const producto = { codigo: 'GA001', categoria: 'Guitarras Acústicas', nombre: 'Guitarra Acústica Folk', marca: 'Yamaha', modelo: 'F310', stock: 8, precio: 129990, descripcion: 'Ideal para iniciantes.' };

describe('Componentes reutilizables', () => {
  it('StockBadge muestra disponible, últimas unidades y agotado', () => {
    const { rerender } = render(<StockBadge stock={8} />);
    expect(screen.getByTestId('stock-badge')).toHaveTextContent('Disponible · 8');
    rerender(<StockBadge stock={2} />);
    expect(screen.getByTestId('stock-badge')).toHaveTextContent('Últimas unidades · 2');
    rerender(<StockBadge stock={0} />);
    expect(screen.getByTestId('stock-badge')).toHaveTextContent('Agotado');
  });

  it('FormField asocia la etiqueta con el campo y muestra el error accesible', () => {
    render(<FormField label="Correo electrónico" name="email" error="El correo no es válido" defaultValue="" />);
    const campo = screen.getByLabelText('Correo electrónico');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('El correo no es válido');
  });

  it('ProductCard muestra precio y llama a onAgregar al comprar (mock)', async () => {
    const onAgregar = vi.fn();
    render(
      <MemoryRouter>
        <ProductCard producto={producto} puedeComprar onAgregar={onAgregar} />
      </MemoryRouter>
    );
    expect(screen.getByText('$129.990')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
    expect(onAgregar).toHaveBeenCalledTimes(1);
    expect(onAgregar).toHaveBeenCalledWith(producto);
  });

  it('ProductCard deshabilita la compra cuando el producto está agotado', () => {
    render(
      <MemoryRouter>
        <ProductCard producto={{ ...producto, stock: 0 }} puedeComprar onAgregar={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Sin stock' })).toBeDisabled();
  });

  it('Header colapsa el menú tipo hamburguesa en móvil', async () => {
    renderConApp(<Header />, { sesion: 'cliente' });
    const boton = screen.getByRole('button', { name: /mostrar u ocultar menú/i });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
  });

  it('Header muestra enlaces distintos según el rol', () => {
    const { unmount } = renderConApp(<Header />, { sesion: 'vendedor' });
    expect(screen.getByRole('link', { name: 'Inventario' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument();
    unmount();
    renderConApp(<Header />, { sesion: 'admin' });
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument();
  });
});

describe('Rutas protegidas', () => {
  it('redirige al login cuando no hay sesión', async () => {
    const ProtectedRoute = (await import('../components/ProtectedRoute.jsx')).default;
    renderConApp(<ProtectedRoute />, {
      ruta: '/gestion/pedidos',
      path: '/gestion/pedidos',
      rutas: [{ path: '/login', element: <div>Pantalla de login</div> }],
    });
    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
  });

  it('un cliente no puede entrar a vistas de administrador y vuelve al catálogo', async () => {
    const ProtectedRoute = (await import('../components/ProtectedRoute.jsx')).default;
    renderConApp(<ProtectedRoute roles={['Administrador']} />, {
      ruta: '/admin/usuarios',
      path: '/admin/usuarios',
      sesion: 'cliente',
      rutas: [{ path: '/catalogo', element: <div>Pantalla de catálogo</div> }],
    });
    expect(await screen.findByText('Pantalla de catálogo')).toBeInTheDocument();
  });

  it('un vendedor es redirigido a pedidos cuando intenta abrir reportes', async () => {
    const ProtectedRoute = (await import('../components/ProtectedRoute.jsx')).default;
    renderConApp(<ProtectedRoute roles={['Administrador']} />, {
      ruta: '/admin/reportes',
      path: '/admin/reportes',
      sesion: 'vendedor',
      rutas: [{ path: '/gestion/pedidos', element: <div>Pantalla de pedidos</div> }],
    });
    expect(await screen.findByText('Pantalla de pedidos')).toBeInTheDocument();
  });
});

describe('Formulario de inicio de sesión', () => {
  const rutasLogin = [{ path: '/catalogo', element: <div>Pantalla de catálogo</div> }];

  it('muestra mensajes comprensibles cuando faltan datos', async () => {
    const Login = (await import('../pages/Login.jsx')).default;
    renderConApp(<Login />, { ruta: '/login', path: '/login', rutas: rutasLogin });
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(screen.getByText('Ingresa tu correo electrónico.')).toBeInTheDocument();
    expect(screen.getByText('Ingresa tu contraseña.')).toBeInTheDocument();
  });

  it('informa credenciales incorrectas', async () => {
    const Login = (await import('../pages/Login.jsx')).default;
    renderConApp(<Login />, { ruta: '/login', path: '/login', rutas: rutasLogin });
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'cliente@sonidovivo.cl');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Equivocada1');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeInTheDocument();
    expect(localStorage.getItem('sv_token')).toBeNull();
  });

  it('un cliente con credenciales correctas entra al catálogo', async () => {
    const Login = (await import('../pages/Login.jsx')).default;
    renderConApp(<Login />, { ruta: '/login', path: '/login', rutas: rutasLogin });
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'cliente@sonidovivo.cl');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Cliente123');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(await screen.findByText('Pantalla de catálogo')).toBeInTheDocument();
    expect(localStorage.getItem('sv_token')).not.toBeNull();
  });
});

describe('Catálogo', () => {
  it('filtra los productos al escribir en el buscador', async () => {
    const Catalogo = (await import('../pages/Catalogo.jsx')).default;
    renderConApp(<Catalogo />, { ruta: '/catalogo', path: '/catalogo', sesion: 'cliente' });
    expect(await screen.findByText('51 producto(s) encontrado(s)')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Buscar'), 'shure');
    expect(screen.getByTestId('resultados')).toHaveTextContent('2 producto(s)');
    expect(screen.getByTestId('producto-MI001')).toBeInTheDocument();
  });

  it('agrega un producto al carrito y guarda el carrito del cliente', async () => {
    const Catalogo = (await import('../pages/Catalogo.jsx')).default;
    renderConApp(<Catalogo />, { ruta: '/catalogo', path: '/catalogo', sesion: 'cliente' });
    const tarjeta = await screen.findByTestId('producto-GA001');
    await userEvent.click(within(tarjeta).getByRole('button', { name: 'Agregar al carrito' }));
    expect(await screen.findByText(/se agregó al carrito/)).toBeInTheDocument();
    const guardado = JSON.parse(localStorage.getItem('sv_carrito_3'));
    expect(guardado[0]).toMatchObject({ codigo: 'GA001', cantidad: 1 });
  });
});
