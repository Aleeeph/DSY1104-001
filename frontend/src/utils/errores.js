/** Lanza un Error con el detalle por campo si el objeto de validación tiene errores. */
export function lanzarSiHayErrores(errores, mensaje) {
  if (Object.keys(errores).length) throw Object.assign(new Error(mensaje), { errores });
}
