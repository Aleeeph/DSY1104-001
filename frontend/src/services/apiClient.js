import { leer } from '../utils/storage.js';

export const CLAVE_TOKEN = 'sv_token';
const BASE = String(import.meta.env?.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

/** Error de una llamada a la API: estado HTTP (0 si no hubo conexión), mensaje y errores por campo. */
export class ApiError extends Error {
  constructor(mensaje, { estado = 0, errores = {} } = {}) {
    super(mensaje);
    this.name = 'ApiError';
    this.estado = estado;
    this.errores = errores;
  }
}

let alSesionInvalida = null;

/** Registra la función que se ejecuta cuando el backend responde 401 a una solicitud con token. */
export function configurarSesionInvalida(manejador) {
  alSesionInvalida = manejador;
}

/**
 * Llama a la API REST. Agrega el encabezado Authorization con el token guardado y traduce
 * las respuestas de error a ApiError.
 */
export async function api(ruta, { metodo = 'GET', cuerpo, conAuth = true } = {}) {
  const token = conAuth ? leer(CLAVE_TOKEN, null) : null;
  const headers = { Accept: 'application/json' };
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.');
  }

  if (respuesta.status === 204) return null;

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    const mensaje = datos?.mensaje || `Error ${respuesta.status} al comunicarse con el servidor.`;
    if (respuesta.status === 401 && token && alSesionInvalida) alSesionInvalida(mensaje);
    throw new ApiError(mensaje, { estado: respuesta.status, errores: datos?.errores || {} });
  }
  return datos;
}
