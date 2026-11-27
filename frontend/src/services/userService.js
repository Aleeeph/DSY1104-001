import { api } from './apiClient.js';
import { validarUsuario } from '../utils/validators.js';
import { lanzarSiHayErrores } from '../utils/errores.js';

export const ROLES = ['Administrador', 'Vendedor', 'Cliente'];

export function listarUsuarios() {
  return api('/api/usuarios');
}

function cuerpoUsuario(datos) {
  return {
    nombre: datos.nombre.trim(),
    email: datos.email.trim(),
    telefono: (datos.telefono || '').trim(),
    rol: datos.rol,
    password: datos.password || null,
  };
}

export function crearUsuario(datos) {
  lanzarSiHayErrores(validarUsuario(datos, { esNuevo: true }), 'Datos de usuario inválidos.');
  return api('/api/usuarios', { metodo: 'POST', cuerpo: cuerpoUsuario(datos) });
}

export function actualizarUsuario(id, datos) {
  lanzarSiHayErrores(validarUsuario(datos, { esNuevo: false }), 'Datos de usuario inválidos.');
  return api(`/api/usuarios/${id}`, { metodo: 'PUT', cuerpo: cuerpoUsuario(datos) });
}

export function cambiarEstadoUsuario(id, activo) {
  return api(`/api/usuarios/${id}/estado`, { metodo: 'PATCH', cuerpo: { activo } });
}
