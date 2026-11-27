// Acceso seguro a localStorage. Se usa para la sesión (token y usuario) y para el carrito de cada usuario.

export function leer(clave, porDefecto) {
  try {
    const crudo = localStorage.getItem(clave);
    return crudo ? JSON.parse(crudo) : porDefecto;
  } catch {
    return porDefecto;
  }
}

export function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // almacenamiento no disponible: se ignora
  }
}

export function borrar(clave) {
  try {
    localStorage.removeItem(clave);
  } catch {
    // ignorado
  }
}
