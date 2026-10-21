// Capa de persistencia simulada con localStorage. En la Parcial 3 será reemplazada por llamadas a la API REST.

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

/** Hash simulado de contraseñas (NO es seguro; en Parcial 3 el backend usará BCrypt). */
export function hashSimulado(texto) {
  let h1 = 5381;
  let h2 = 52711;
  const s = String(texto);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = (h1 * 33) ^ c;
    h2 = (h2 * 31) ^ c;
  }
  return 'h' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
}
