// Validaciones de formularios. Cada función devuelve un objeto { campo: 'mensaje' }.
// Si el objeto está vacío, el formulario es válido.

export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validarEmail(email) {
  return REGEX_EMAIL.test(String(email || '').trim());
}

/** Teléfono móvil chileno: 9 dígitos que parten con 9, con o sin +56. */
export function validarTelefono(telefono) {
  const limpio = String(telefono || '').replace(/[\s+\-()]/g, '');
  return /^(56)?9\d{8}$/.test(limpio);
}

/** Contraseña: mínimo 8 caracteres, con al menos una letra y un número. */
export function validarPassword(password) {
  const p = String(password || '');
  return p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
}

const MSG_PASSWORD = 'La contraseña debe tener al menos 8 caracteres, con letras y números.';

export function validarLogin({ email, password }) {
  const errores = {};
  if (!String(email || '').trim()) errores.email = 'Ingresa tu correo electrónico.';
  else if (!validarEmail(email)) errores.email = 'El correo no tiene un formato válido.';
  if (!password) errores.password = 'Ingresa tu contraseña.';
  return errores;
}

export function validarRegistro({ nombre, email, telefono, password, confirmar }) {
  const errores = {};
  if (!String(nombre || '').trim() || String(nombre).trim().length < 3) {
    errores.nombre = 'Ingresa tu nombre completo (mínimo 3 caracteres).';
  }
  if (!validarEmail(email)) errores.email = 'Ingresa un correo electrónico válido.';
  if (!validarTelefono(telefono)) errores.telefono = 'Ingresa un celular chileno válido, ej: +56 9 1234 5678.';
  if (!validarPassword(password)) errores.password = MSG_PASSWORD;
  if (password !== confirmar) errores.confirmar = 'Las contraseñas no coinciden.';
  return errores;
}

export function validarCheckout(datos) {
  const errores = {};
  const d = datos || {};
  if (!String(d.nombre || '').trim() || String(d.nombre).trim().length < 3) {
    errores.nombre = 'Ingresa el nombre de quien recibe el pedido.';
  }
  if (!validarEmail(d.email)) errores.email = 'Ingresa un correo electrónico válido.';
  if (!validarTelefono(d.telefono)) errores.telefono = 'Ingresa un celular chileno válido, ej: +56 9 1234 5678.';
  if (!['despacho', 'retiro'].includes(d.tipoEntrega)) {
    errores.tipoEntrega = 'Selecciona despacho o retiro en tienda.';
  }
  if (d.tipoEntrega === 'despacho') {
    if (!String(d.direccion || '').trim() || String(d.direccion).trim().length < 5) {
      errores.direccion = 'Ingresa la dirección de despacho (calle y número).';
    }
    if (!String(d.comuna || '').trim()) errores.comuna = 'Ingresa la comuna.';
    if (!String(d.region || '').trim()) errores.region = 'Selecciona la región.';
    if (!['Starken', 'Chilexpress'].includes(d.courier)) errores.courier = 'Selecciona un courier.';
  }
  if (!['transferencia', 'pago_tienda'].includes(d.metodoPago)) {
    errores.metodoPago = 'Selecciona un método de pago.';
  } else if (d.metodoPago === 'pago_tienda' && d.tipoEntrega !== 'retiro') {
    errores.metodoPago = 'El pago en tienda solo está disponible con retiro en tienda.';
  } else if (d.metodoPago === 'transferencia' && !/^[A-Za-z0-9]{6,20}$/.test(String(d.nroOperacion || '').trim())) {
    errores.nroOperacion = 'Ingresa el N° de operación del comprobante (6 a 20 letras o números).';
  }
  return errores;
}

export function validarProducto(p, { esNuevo = true } = {}) {
  const errores = {};
  if (esNuevo && !/^[A-Z]{2}\d{3}$/.test(String(p.codigo || '').trim())) {
    errores.codigo = 'El código debe tener 2 letras mayúsculas y 3 números, ej: GA006.';
  }
  if (!String(p.categoria || '').trim()) errores.categoria = 'Selecciona una categoría.';
  if (!String(p.nombre || '').trim() || String(p.nombre).trim().length < 3) errores.nombre = 'Ingresa el nombre del producto.';
  if (!String(p.marca || '').trim()) errores.marca = 'Ingresa la marca.';
  if (!String(p.modelo || '').trim()) errores.modelo = 'Ingresa el modelo.';
  const stock = Number(p.stock);
  if (p.stock === '' || p.stock === null || p.stock === undefined || !Number.isInteger(stock) || stock < 0) {
    errores.stock = 'El stock debe ser un número entero mayor o igual a 0.';
  }
  const precio = Number(p.precio);
  if (p.precio === '' || !Number.isInteger(precio) || precio <= 0) {
    errores.precio = 'El precio debe ser un número entero mayor a 0.';
  }
  if (!String(p.descripcion || '').trim()) errores.descripcion = 'Ingresa una descripción breve.';
  return errores;
}

export function validarStock(valor) {
  const n = Number(valor);
  if (valor === '' || valor === null || valor === undefined || !Number.isInteger(n) || n < 0) {
    return 'Ingresa un entero mayor o igual a 0.';
  }
  return '';
}

export function validarUsuario({ nombre, email, telefono, rol, password }, { esNuevo = true } = {}) {
  const errores = {};
  if (!String(nombre || '').trim() || String(nombre).trim().length < 3) errores.nombre = 'Ingresa el nombre completo.';
  if (!validarEmail(email)) errores.email = 'Ingresa un correo electrónico válido.';
  if (telefono && !validarTelefono(telefono)) errores.telefono = 'El celular no es válido, ej: +56 9 1234 5678.';
  if (!['Administrador', 'Vendedor', 'Cliente'].includes(rol)) errores.rol = 'Selecciona un rol.';
  if (esNuevo || password) {
    if (!validarPassword(password)) errores.password = MSG_PASSWORD;
  }
  return errores;
}
