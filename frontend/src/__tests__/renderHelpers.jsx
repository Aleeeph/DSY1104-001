import { render } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import { guardar } from '../utils/storage.js';

// IDs de los usuarios de demostración sembrados por userService
export const SESION = { admin: 1, vendedor: 2, cliente: 3 };

/**
 * Renderiza un componente con Router, sesión simulada y carrito.
 * - sesion: 'admin' | 'vendedor' | 'cliente' | null
 * - carrito: items iniciales del carrito del cliente
 * - rutas: rutas extra para comprobar navegaciones
 */
export function renderConApp(ui, { ruta = '/', path = '/', sesion = null, carrito = null, rutas = [] } = {}) {
  if (sesion) guardar('sv_sesion', SESION[sesion]);
  if (carrito) guardar(`sv_carrito_${SESION.cliente}`, carrito);
  return render(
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
}
