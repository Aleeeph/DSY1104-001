import { describe, it, expect } from 'vitest';
import { screen, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import { listarProductos } from '../services/productService.js';
import { instalarApiFalsa } from './fakeApi.js';
import { iniciarSesionGuardada } from './renderHelpers.jsx';

function Panel() {
  const { usuario, cargando, motivoSalida, login, logout } = useAuth();
  return (
    <div>
      <div data-testid="estado">{cargando ? 'verificando' : usuario ? `sesion:${usuario.nombre}` : 'sin sesion'}</div>
      <div data-testid="motivo">{motivoSalida}</div>
      <button type="button" onClick={() => login({ email: 'cliente@sonidovivo.cl', password: 'Cliente123' })}>Entrar</button>
      <button type="button" onClick={() => listarProductos().catch(() => {})}>Consultar</button>
      <button type="button" onClick={logout}>Salir</button>
    </div>
  );
}

function montar() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Panel />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Gestión y persistencia de la sesión', () => {
  it('conserva la sesión al recargar y la valida contra el backend', async () => {
    const api = instalarApiFalsa();
    iniciarSesionGuardada('vendedor');
    montar();
    expect(await screen.findByText('sesion:Vendedor Demo')).toBeInTheDocument();
    const [url, init] = api.fetch.mock.calls[0];
    expect(url).toContain('/api/auth/me');
    expect(init.headers.Authorization).toMatch(/^Bearer /);
  });

  it('sin token guardado no hay sesión ni llamadas a la API', () => {
    const api = instalarApiFalsa();
    montar();
    expect(screen.getByTestId('estado')).toHaveTextContent('sin sesion');
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it('descarta un token vencido guardado en el navegador', () => {
    instalarApiFalsa();
    iniciarSesionGuardada('cliente', { exp: Math.floor(Date.now() / 1000) - 60 });
    montar();
    expect(screen.getByTestId('estado')).toHaveTextContent('sin sesion');
    expect(localStorage.getItem('sv_token')).toBeNull();
  });

  it('el inicio de sesión guarda el token y el cierre de sesión lo borra', async () => {
    instalarApiFalsa();
    montar();
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('sesion:Cliente Demo')).toBeInTheDocument();
    expect(localStorage.getItem('sv_token')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Salir' }));
    expect(screen.getByTestId('estado')).toHaveTextContent('sin sesion');
    expect(localStorage.getItem('sv_token')).toBeNull();
    expect(localStorage.getItem('sv_usuario')).toBeNull();
  });

  it('una respuesta 401 cierra la sesión y deja el motivo para el login', async () => {
    const api = instalarApiFalsa();
    iniciarSesionGuardada('cliente');
    montar();
    expect(await screen.findByText('sesion:Cliente Demo')).toBeInTheDocument();
    api.estado.rechazarToken = true;
    await userEvent.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(await screen.findByText('sin sesion')).toBeInTheDocument();
    expect(screen.getByTestId('motivo')).toHaveTextContent('La sesión expiró');
    expect(localStorage.getItem('sv_token')).toBeNull();
  });

  it('si el backend rechaza el token al abrir la aplicación, la sesión se cierra', async () => {
    const api = instalarApiFalsa();
    api.estado.rechazarToken = true;
    iniciarSesionGuardada('cliente');
    montar();
    expect(await screen.findByText('sin sesion')).toBeInTheDocument();
  });

  it('al vencer la sesión la ruta protegida redirige al login y explica el motivo', async () => {
    const ProtectedRoute = (await import('../components/ProtectedRoute.jsx')).default;
    const Login = (await import('../pages/Login.jsx')).default;
    const api = instalarApiFalsa();
    api.estado.rechazarToken = true;
    iniciarSesionGuardada('cliente');
    render(
      <MemoryRouter initialEntries={['/catalogo']}>
        <AuthProvider>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/catalogo" element={<div>Pantalla de catálogo</div>} />
            </Route>
            <Route path="/login" element={<Login />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText(/La sesión expiró/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeInTheDocument();
  });
});
