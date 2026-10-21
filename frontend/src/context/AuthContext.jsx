import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { iniciarSesion, registrarCliente, obtenerSesion, cerrarSesion } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => obtenerSesion());

  const login = useCallback((credenciales) => {
    const u = iniciarSesion(credenciales);
    setUsuario(u);
    return u;
  }, []);

  const registrar = useCallback((datos) => {
    const u = registrarCliente(datos);
    setUsuario(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    cerrarSesion();
    setUsuario(null);
  }, []);

  const value = useMemo(() => ({ usuario, login, registrar, logout }), [usuario, login, registrar, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}

/** Ruta de inicio según el rol del usuario. */
export function rutaInicio(usuario) {
  if (!usuario) return '/login';
  if (usuario.rol === 'Administrador') return '/admin/reportes';
  if (usuario.rol === 'Vendedor') return '/gestion/pedidos';
  return '/catalogo';
}
