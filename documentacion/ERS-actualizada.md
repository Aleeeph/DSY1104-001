# Sonido Vivo. Especificación de requerimientos (versión EP3)

DSY1104 Desarrollo Full Stack II. Forma B, Tienda Sonido Vivo.

## 1. Contexto

Sonido Vivo vende instrumentos, equipos de sonido y accesorios (340 referencias; se trabaja con una muestra de 51 productos
y 10 categorías). Antes de la solución atendía por WhatsApp e Instagram, controlaba el inventario en Excel y registraba ventas
en cuadernos. Problemas: mensajes sin respuesta, catálogo desactualizado, stock desfasado, doble venta del mismo producto y
falta de historial por cliente.

## 2. Objetivos

1. Catálogo consultable con precio y disponibilidad actualizada.
2. Pedido formal en línea con despacho o retiro, pago y seguimiento.
3. Visibilidad del stock y de los pedidos para vendedores y administrador.
4. Descuento automático de stock al confirmar un pedido.
5. Resumen de ventas por período para el administrador.
6. Autenticación y permisos por rol aplicados en el servidor.

## 3. Roles

| Rol | Puede | No puede |
| --- | --- | --- |
| Administrador | Usuarios, productos, pedidos, inventario, reportes | Crear pedidos |
| Vendedor | Ver y actualizar pedidos y stock | Gestionar usuarios, crear o eliminar productos, ver reportes |
| Cliente | Consultar catálogo, comprar, ver sus pedidos | Ver pedidos de otros clientes, acceder a vistas de gestión |

## 4. Requerimientos funcionales

| Id | Requerimiento | Vista | Endpoint |
| --- | --- | --- | --- |
| RF-01 | Iniciar y cerrar sesión | Login, Header | POST /api/auth/login |
| RF-02 | Registro público de clientes | Registro | POST /api/auth/registro |
| RF-03 | Catálogo con búsqueda, categoría, marca, precio máximo, orden y solo con stock | Catálogo | GET /api/productos, GET /api/categorias |
| RF-04 | Detalle y disponibilidad de un producto | Detalle | GET /api/productos/{codigo} |
| RF-05 | Carrito con tope igual al stock | Carrito | (cliente) |
| RF-06 | Confirmar pedido con despacho o retiro y pago | Checkout | POST /api/pedidos |
| RF-07 | Validación y descuento atómico de stock al confirmar | Checkout | POST /api/pedidos |
| RF-08 | Historial y seguimiento de pedidos del cliente | Mis pedidos, Detalle | GET /api/pedidos/mis, GET /api/pedidos/{codigo} |
| RF-09 | Gestionar estado de pedidos y N° de seguimiento | Gestión de pedidos | GET /api/pedidos, PATCH /api/pedidos/{codigo}/estado |
| RF-10 | Consultar y actualizar stock | Inventario | PATCH /api/productos/{codigo}/stock |
| RF-11 | CRUD de productos | Inventario | POST, PUT, DELETE /api/productos |
| RF-12 | CRUD de usuarios, desactivar y asignar roles | Usuarios | /api/usuarios |
| RF-13 | Ventas por período y categoría, productos más vendidos, alertas de stock | Reportes | GET /api/reportes/ventas |
| RF-14 | Ubicación de la tienda | Ubicación | (cliente) |
| RF-15 | Persistencia de la sesión al recargar y tratamiento de sesión vencida | Toda la aplicación | GET /api/auth/me |

## 5. Requerimientos no funcionales

| Id | Requerimiento |
| --- | --- |
| RNF-01 | Contraseñas almacenadas con BCrypt |
| RNF-02 | Tokens JWT firmados con vigencia limitada |
| RNF-03 | Autorización por rol en el backend para todo endpoint sensible |
| RNF-04 | Respuestas de error con formato único y mensajes comprensibles |
| RNF-05 | Interfaz responsiva (360, 768 y 1280 px) |
| RNF-06 | Ejecución reproducible con instrucciones y datos de demostración |

## 6. Vistas y rutas

| Ruta | Vista | Acceso |
| --- | --- | --- |
| /login, /registro | Autenticación | Público |
| /catalogo, /producto/:codigo, /pedido/:id, /ubicacion | Catálogo, detalle, pedido, tienda | Autenticado (el pedido solo lo ve su dueño o el personal) |
| /carrito, /checkout, /mis-pedidos | Compra y seguimiento | Cliente |
| /gestion/pedidos, /gestion/inventario | Operación de tienda | Vendedor, Administrador |
| /admin/usuarios, /admin/reportes | Administración | Administrador |

## 7. Validaciones

| Formulario | Campos y reglas |
| --- | --- |
| Login | Correo con formato válido, contraseña obligatoria |
| Registro | Nombre de 3 o más caracteres, correo, celular chileno, contraseña de 8 o más caracteres con letras y números, confirmación |
| Checkout | Contacto; despacho: dirección, comuna, región, courier; transferencia: N° de operación de 6 a 20 caracteres alfanuméricos; pago en tienda solo con retiro |
| Producto | Código de 2 letras y 3 números único, categoría existente, nombre, marca, modelo, stock entero mayor o igual a 0, precio entero mayor a 0, descripción |
| Usuario | Nombre, correo único, celular opcional, rol, contraseña obligatoria al crear |
| Estado de pedido | Avance secuencial; N° de seguimiento de 5 a 40 caracteres al despachar un envío |
| Reporte | Fecha desde menor o igual a fecha hasta |

Las validaciones se aplican en el frontend y se repiten en el backend.

## 8. Reglas de negocio

- Estados del pedido: En preparación, Despachado, Entregado. El avance es secuencial.
- En un retiro, Despachado equivale a listo para retiro y no exige N° de seguimiento.
- Envío por despacho: $5.990; gratis desde $150.000. Retiro: $0. Precios con IVA incluido.
- Stock bajo: 3 unidades o menos. Agotado: 0.
- El servidor calcula precios, envío y total con los valores del catálogo.
- El descuento de stock ocurre en una transacción con bloqueo de los productos. Si un producto no alcanza no se descuenta ninguno.
- No se puede desactivar al único administrador activo ni la propia cuenta.
- El registro público siempre crea usuarios con rol Cliente.
- El pago por transferencia se registra con el N° de operación del comprobante; no hay integración con una pasarela de pago.

## 9. Supuestos

- La dirección y las coordenadas de la tienda son referenciales.
- El mapa usa OpenStreetMap embebido.
- Las imágenes de producto no están disponibles; cada tarjeta muestra la categoría.
- Los pedidos PV-0001 a PV-0004 son datos de demostración y no descuentan stock.

## 10. Alcance pendiente para el EFT

- Despliegue del backend en contenedor.
- Mapa con Leaflet.
- Migraciones versionadas de base de datos.
- Revisión de las correcciones indicadas en las evaluaciones anteriores.
