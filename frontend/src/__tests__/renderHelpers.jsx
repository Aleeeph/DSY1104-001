import { render } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import { guardar } from '../utils/storage.js';
import { instalarApiFalsa, crearToken, USUARIOS_DEMO } from './fakeApi.js';

/** Guarda en localStorage una sesión válida para el usuario de demostración indicado. */
export function iniciarSesionGuardada(sesion, opciones = {}) {
  const usuario = USUARIOS_DEMO[sesion];
  guardar('sv_token', crearToken({ id: usuario.id, rol: usuario.rol, ...opciones }));
  guardar('sv_usuario', usuario);
}

/**
 * Renderiza un componente con Router, sesión, carrito y API simulada.
 * - sesion: 'admin' | 'vendedor' | 'cliente' | null (sesión guardada en localStorage)
 * - carrito: items iniciales del carrito del cliente
 * - rutas: rutas extra para comprobar navegaciones
 * - api: API simulada ya instalada (si no se indica se instala una nueva)
 * Devuelve el resultado de render más { api } con el estado de la API simulada.
 */
export function renderConApp(ui, { ruta = '/', path = '/', sesion = null, carrito = null, rutas = [], api = null } = {}) {
  const fake = api || instalarApiFalsa();
  if (sesion) iniciarSesionGuardada(sesion);
  if (carrito) guardar(`sv_carrito_${USUARIOS_DEMO.cliente.id}`, carrito);
  const resultado = render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path={path} element={ui} />
            {rutas.map((r) => (
              <Route key={r.path} path={r.path} element={r.element} />
            ))}
          </Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
  return { ...resultado, api: fake };
}
