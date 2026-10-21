import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from './AuthContext.jsx';
import { leer, guardar } from '../utils/storage.js';
import { agregarItem, cambiarCantidad, quitarItem, subtotal, cantidadTotal } from '../utils/cart.js';

const CartContext = createContext(null);
const claveCarrito = (usuario) => (usuario ? `sv_carrito_${usuario.id}` : null);

export function CartProvider({ children }) {
  const { usuario } = useAuth();
  const [items, setItems] = useState(() => {
    const clave = claveCarrito(usuario);
    return clave ? leer(clave, []) : [];
  });

  // Carga el carrito guardado del usuario cada vez que cambia la sesión.
  useEffect(() => {
    const clave = claveCarrito(usuario);
    setItems(clave ? leer(clave, []) : []);
  }, [usuario]);

  const actualizar = useCallback(
    (fn) => {
      setItems((prev) => {
        const nuevo = fn(prev);
        const clave = claveCarrito(usuario);
        if (clave) guardar(clave, nuevo);
        return nuevo;
      });
    },
    [usuario]
  );

  const agregar = useCallback((producto, cantidad = 1) => actualizar((p) => agregarItem(p, producto, cantidad)), [actualizar]);
  const cambiar = useCallback((codigo, cantidad) => actualizar((p) => cambiarCantidad(p, codigo, cantidad)), [actualizar]);
  const quitar = useCallback((codigo) => actualizar((p) => quitarItem(p, codigo)), [actualizar]);
  const vaciar = useCallback(() => actualizar(() => []), [actualizar]);

  const value = useMemo(
    () => ({ items, agregar, cambiar, quitar, vaciar, subtotal: subtotal(items), cantidad: cantidadTotal(items) }),
    [items, agregar, cambiar, quitar, vaciar]
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
}
