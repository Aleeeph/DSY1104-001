import { api } from './apiClient.js';
import { leer, guardar, borrar } from '../utils/storage.js';
import { validarLogin, validarRegistro } from '../utils/validators.js';
import { lanzarSiHayErrores } from '../utils/errores.js';

export { CLAVE_TOKEN } from './apiClient.js';
export const CLAVE_USUARIO = 'sv_usuario';

/** Lee el contenido (payload) de un JWT sin verificar la firma; la firma la verifica el backend. */
export function decodificarToken(token) {
  try {
    const cuerpo = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(cuerpo));
  } catch {
    return null;
  }
}

export function tokenVigente(token) {
  const exp = decodificarToken(token)?.exp;
  return typeof exp === 'number' && exp * 1000 > Date.now();
}

/** Devuelve la sesión guardada { token, usuario } o null si no existe o el token venció. */
export function leerSesion() {
  const token = leer('sv_token', null);
  const usuario = leer(CLAVE_USUARIO, null);
  if (token && usuario && tokenVigente(token)) return { token, usuario };
  if (token || usuario) borrarSesion();
  return null;
}

export function guardarSesion({ token, usuario }) {
  guardar('sv_token', token);
  guardar(CLAVE_USUARIO, usuario);
}

export function borrarSesion() {
  borrar('sv_token');
  borrar(CLAVE_USUARIO);
}

export async function iniciarSesion({ email, password }) {
  lanzarSiHayErrores(validarLogin({ email, password }), 'Revisa los datos ingresados.');
  const r = await api('/api/auth/login', {
    metodo: 'POST',
    cuerpo: { email: email.trim(), password },
    conAuth: false,
  });
  return { token: r.token, usuario: r.usuario };
}

/** El registro público siempre crea usuarios con rol Cliente (lo define el backend). */
export async function registrarCliente(datos) {
  lanzarSiHayErrores(validarRegistro(datos), 'Revisa los datos ingresados.');
  const r = await api('/api/auth/registro', {
    metodo: 'POST',
    cuerpo: { nombre: datos.nombre.trim(), email: datos.email.trim(), telefono: datos.telefono.trim(), password: datos.password },
    conAuth: false,
  });
  return { token: r.token, usuario: r.usuario };
}

export function obtenerPerfil() {
  return api('/api/auth/me');
}
