# Pruebas de integración

DSY1104 EP3. Sonido Vivo.

## 1. Pruebas automatizadas

### Backend (`mvn test`)

Clases: `ApiIntegracionTest` (Spring Boot, MockMvc, H2 en memoria) y `JwtServiceTest`.

| Caso | Resultado esperado |
| --- | --- |
| Login con credenciales correctas | 200, token y usuario sin hash |
| Login con clave incorrecta | 401 |
| Login sin datos | 400 con errores por campo |
| Registro | 201 con rol Cliente aunque se envíe otro rol; correo repetido 409 |
| Solicitud sin token | 401 |
| Token manipulado | 401 |
| Token expirado | 401 |
| GET /api/auth/me | Usuario de la sesión |
| Cliente en usuarios, reportes y pedidos globales | 403 |
| Vendedor en usuarios y reportes | 403 |
| Administrador en usuarios y reportes | 200 |
| Vendedor actualiza stock | 200 |
| Vendedor elimina producto | 403 |
| Stock negativo | 400 |
| CRUD de productos por administrador | 201, 409 al repetir, 200, 204, 404 |
| Código de producto inválido | 400 |
| Cliente confirma pedido | 201, descuento de stock, total correcto |
| Precio del pedido | Igual al precio del catálogo |
| Stock insuficiente | 409 y stock sin cambios |
| Despacho sin dirección | 400 |
| Pedido creado por vendedor o administrador | 403 |
| Cliente consulta pedido de otro cliente | 403; propio y vendedor 200 |
| Avance de estado | 409 si salta estado, 400 sin seguimiento, 200 con seguimiento, 403 para cliente |
| Desactivar único administrador | 409 |
| Usuario desactivado con token vigente | 401 |

### Frontend (`npm test`)

| Archivo | Contenido |
| --- | --- |
| apiClient.test.js | Encabezado Authorization, errores, 401, 403, sin conexión, 204 |
| services.test.js | Servicios contra la API simulada, validación previa, reglas de pedido |
| sesion.test.jsx | Persistencia al recargar, token vencido, cierre por 401, redirección al login con motivo |
| components.test.jsx | Componentes, encabezado por rol, rutas protegidas, login, catálogo |
| flujos.test.jsx | Carrito, checkout, inventario, pedidos, usuarios, reportes, errores del backend |
| validators.test.js, cart.test.js | Validaciones y lógica del carrito |

## 2. Pruebas manuales de integración

Preparación: base de datos vacía, backend y frontend en ejecución, datos de demostración cargados.

| N° | Caso | Pasos | Resultado esperado | Resultado obtenido | Fecha |
| --- | --- | --- | --- | --- | --- |
| 1 | Login por rol | Ingresar con cada cuenta | Cada rol llega a su vista de inicio | | |
| 2 | Persistencia de sesión | Iniciar sesión y recargar con F5 | Se mantiene la sesión | | |
| 3 | Sesión expirada | Establecer `JWT_EXPIRACION_MINUTOS=1`, esperar y consultar | Redirección al login con mensaje | | |
| 4 | Token alterado | Modificar `sv_token` en localStorage y recargar | Redirección al login | | |
| 5 | Ruta sin permiso | Como cliente abrir `#/admin/usuarios` | Redirección al catálogo | | |
| 6 | Endpoint sin permiso | Con token de cliente ejecutar `GET /api/usuarios` en Swagger | 403 | | |
| 7 | CRUD de productos | Como administrador crear, editar y eliminar un producto | Cambios reflejados en la vista y en Swagger | | |
| 8 | Pedido | Como cliente confirmar un pedido | Stock descontado, pedido en el historial | | |
| 9 | Stock insuficiente | Reducir el stock desde otra sesión y confirmar | Mensaje de stock insuficiente | | |
| 10 | Seguimiento | Como vendedor despachar con N° de seguimiento | El cliente ve el nuevo estado | | |
| 11 | Pedido ajeno | Como cliente abrir el pedido de otro cliente | Mensaje de permiso denegado | | |
| 12 | Reporte | Como administrador consultar ventas del período | Totales coherentes con los pedidos | | |
| 13 | Usuario desactivado | Desactivar un usuario con sesión abierta y usar su sesión | Pierde el acceso | | |

## 3. Registro de ejecución

| Fecha | Comando | Resultado | Responsable |
| --- | --- | --- | --- |
| | `mvn test` | | |
| | `npm test` | | |
| | `npm run coverage` | | |
