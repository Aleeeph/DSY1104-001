import { leer, guardar, hashSimulado } from '../utils/storage.js';
import { validarUsuario } from '../utils/validators.js';

const CLAVE = 'sv_usuarios';
export const ROLES = ['Administrador', 'Vendedor', 'Cliente'];

const USUARIOS_SEED = [
  { id: 1, nombre: 'Dueño Sonido Vivo', email: 'admin@sonidovivo.cl', telefono: '+56 9 1111 1111', rol: 'Administrador', activo: true, passHash: hashSimulado('Admin123') },
  { id: 2, nombre: 'Vendedor Demo', email: 'vendedor@sonidovivo.cl', telefono: '+56 9 2222 2222', rol: 'Vendedor', activo: true, passHash: hashSimulado('Vendedor123') },
  { id: 3, nombre: 'Cliente Demo', email: 'cliente@sonidovivo.cl', telefono: '+56 9 3333 3333', rol: 'Cliente', activo: true, passHash: hashSimulado('Cliente123') },
];

export function listarUsuarios() {
  let usuarios = leer(CLAVE, null);
  if (!usuarios) {
    usuarios = USUARIOS_SEED.map((u) => ({ ...u }));
    guardar(CLAVE, usuarios);
  }
  return usuarios;
}

export function obtenerUsuario(id) {
  return listarUsuarios().find((u) => u.id === id) || null;
}

/** Quita el hash antes de exponer el usuario a la interfaz. */
export function sinClave(usuario) {
  if (!usuario) return null;
  const { passHash, ...resto } = usuario;
  return resto;
}

function siguienteId(usuarios) {
  return usuarios.reduce((max, u) => Math.max(max, u.id), 0) + 1;
}

export function crearUsuario(datos) {
  const errores = validarUsuario(datos, { esNuevo: true });
  if (Object.keys(errores).length) throw Object.assign(new Error('Datos de usuario inválidos.'), { errores });
  const usuarios = listarUsuarios();
  const email = datos.email.trim().toLowerCase();
  if (usuarios.some((u) => u.email === email)) {
    throw Object.assign(new Error('Ya existe un usuario con ese correo.'), { errores: { email: 'Ya existe un usuario con ese correo.' } });
  }
  const nuevo = {
    id: siguienteId(usuarios),
    nombre: datos.nombre.trim(),
    email,
    telefono: (datos.telefono || '').trim(),
    rol: datos.rol,
    activo: true,
    passHash: hashSimulado(datos.password),
  };
  guardar(CLAVE, [...usuarios, nuevo]);
  return sinClave(nuevo);
}

export function actualizarUsuario(id, datos) {
  const errores = validarUsuario(datos, { esNuevo: false });
  if (Object.keys(errores).length) throw Object.assign(new Error('Datos de usuario inválidos.'), { errores });
  const usuarios = listarUsuarios();
  if (!usuarios.some((u) => u.id === id)) throw new Error('El usuario no existe.');
  const email = datos.email.trim().toLowerCase();
  if (usuarios.some((u) => u.email === email && u.id !== id)) {
    throw Object.assign(new Error('Ya existe un usuario con ese correo.'), { errores: { email: 'Ya existe un usuario con ese correo.' } });
  }
  let actualizado = null;
  const lista = usuarios.map((u) => {
    if (u.id !== id) return u;
    actualizado = {
      ...u,
      nombre: datos.nombre.trim(),
      email,
      telefono: (datos.telefono || '').trim(),
      rol: datos.rol,
      passHash: datos.password ? hashSimulado(datos.password) : u.passHash,
    };
    return actualizado;
  });
  guardar(CLAVE, lista);
  return sinClave(actualizado);
}

export function cambiarEstadoUsuario(id, activo) {
  const usuarios = listarUsuarios();
  const objetivo = usuarios.find((u) => u.id === id);
  if (!objetivo) throw new Error('El usuario no existe.');
  if (!activo && objetivo.rol === 'Administrador') {
    const otrosAdmins = usuarios.filter((u) => u.rol === 'Administrador' && u.activo && u.id !== id);
    if (otrosAdmins.length === 0) throw new Error('No se puede desactivar al único administrador activo.');
  }
  guardar(CLAVE, usuarios.map((u) => (u.id === id ? { ...u, activo } : u)));
}
