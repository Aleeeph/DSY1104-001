import { leer, guardar, borrar, hashSimulado } from '../utils/storage.js';
import { validarLogin, validarRegistro } from '../utils/validators.js';
import { listarUsuarios, sinClave, crearUsuario } from './userService.js';

const CLAVE_SESION = 'sv_sesion';

export function iniciarSesion({ email, password }) {
  const errores = validarLogin({ email, password });
  if (Object.keys(errores).length) throw Object.assign(new Error('Revisa los datos ingresados.'), { errores });
  const usuario = listarUsuarios().find((u) => u.email === email.trim().toLowerCase());
  if (!usuario || usuario.passHash !== hashSimulado(password)) {
    throw new Error('Correo o contraseña incorrectos.');
  }
  if (!usuario.activo) throw new Error('Tu cuenta está desactivada. Contacta al administrador.');
  guardar(CLAVE_SESION, usuario.id);
  return sinClave(usuario);
}

/** El registro público siempre crea usuarios con rol Cliente. */
export function registrarCliente(datos) {
  const errores = validarRegistro(datos);
  if (Object.keys(errores).length) throw Object.assign(new Error('Revisa los datos ingresados.'), { errores });
  const nuevo = crearUsuario({
    nombre: datos.nombre,
    email: datos.email,
    telefono: datos.telefono,
    password: datos.password,
    rol: 'Cliente',
  });
  guardar(CLAVE_SESION, nuevo.id);
  return nuevo;
}

export function obtenerSesion() {
  const id = leer(CLAVE_SESION, null);
  if (id === null) return null;
  const usuario = listarUsuarios().find((u) => u.id === id);
  return usuario && usuario.activo ? sinClave(usuario) : null;
}

export function cerrarSesion() {
  borrar(CLAVE_SESION);
}
