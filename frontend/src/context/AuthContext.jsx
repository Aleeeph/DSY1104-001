import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  iniciarSesion, registrarCliente, obtenerPerfil, leerSesion, guardarSesion, borrarSesion,
  decodificarToken, CLAVE_TOKEN,
} from '../services/authService.js';
import { configurarSesionInvalida } from '../services/apiClient.js';

const AuthContext = createContext(null);
export const MENSAJE_SESION_VENCIDA = 'Tu sesión expiró o ya no es válida. Inicia sesión nuevamente.';

export function AuthProvider({ children }) {
  const [inicial] = useState(() => leerSesion());
  const [sesion, setSesion] = useState(inicial);
  const [verificando, setVerificando] = useState(inicial !== null);
  const [motivoSalida, setMotivoSalida] = useState('');

  const cerrar = useCallback((motivo = '') => {
    borrarSesion();
    setSesion(null);
    setMotivoSalida(motivo);
  }, []);

  // Una respuesta 401 del backend a una solicitud con token cierra la sesión local.
  useEffect(() => {
    configurarSesionInvalida((mensaje) => cerrar(mensaje || MENSAJE_SESION_VENCIDA));
    return () => configurarSesionInvalida(null);
  }, [cerrar]);

  // Al cargar la aplicación se valida el token guardado contra el backend.
  useEffect(() => {
    if (!inicial) return undefined;
    let activo = true;
    obtenerPerfil()
      .then((usuario) => {
        if (!activo) return;
        guardarSesion({ token: inicial.token, usuario });
        setSesion((s) => (s ? { ...s, usuario } : s));
      })
      .catch(() => {})
      .finally(() => {
        if (activo) setVerificando(false);
      });
    return () => {
      activo = false;
    };
  }, [inicial]);

  // La sesión se cierra automáticamente cuando vence el token.
  const token = sesion?.token;
  useEffect(() => {
    if (!token) return undefined;
    const exp = decodificarToken(token)?.exp;
    if (!exp) return undefined;
    const restante = exp * 1000 - Date.now();
    if (restante <= 0) {
      cerrar(MENSAJE_SESION_VENCIDA);
      return undefined;
    }
    const id = setTimeout(() => cerrar(MENSAJE_SESION_VENCIDA), Math.min(restante, 2147483647));
    return () => clearTimeout(id);
  }, [token, cerrar]);

  // Si se cierra la sesión en otra pestaña, se cierra también en esta.
  useEffect(() => {
    const alCambiarAlmacenamiento = (e) => {
      if (e.key === CLAVE_TOKEN && !e.newValue) setSesion(null);
    };
    window.addEventListener('storage', alCambiarAlmacenamiento);
    return () => window.removeEventListener('storage', alCambiarAlmacenamiento);
  }, []);

  const iniciar = useCallback(async (nueva) => {
    guardarSesion(nueva);
    setMotivoSalida('');
    setSesion(nueva);
    return nueva.usuario;
  }, []);

  const login = useCallback(async (credenciales) => iniciar(await iniciarSesion(credenciales)), [iniciar]);
  const registrar = useCallback(async (datos) => iniciar(await registrarCliente(datos)), [iniciar]);
  const logout = useCallback(() => cerrar(''), [cerrar]);
  const limpiarMotivo = useCallback(() => setMotivoSalida(''), []);

  const value = useMemo(
    () => ({ usuario: sesion?.usuario ?? null, cargando: verificando, motivoSalida, login, registrar, logout, limpiarMotivo }),
    [sesion, verificando, motivoSalida, login, registrar, logout, limpiarMotivo]
  );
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
