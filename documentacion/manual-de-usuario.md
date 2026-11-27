# Manual de usuario

Sonido Vivo. DSY1104 EP3.

Cada sección indica la captura de pantalla que debe insertarse. Reemplazar cada línea `[Captura N: ...]` por la imagen correspondiente.

## 1. Acceso a la aplicación

Dirección: http://localhost:5173

Cuentas de demostración:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@sonidovivo.cl | Admin123 |
| Vendedor | vendedor@sonidovivo.cl | Vendedor123 |
| Cliente | cliente@sonidovivo.cl | Cliente123 |

## 2. Inicio de sesión

1. Abrir la aplicación.
2. Ingresar correo y contraseña.
3. Presionar Ingresar.

[Captura 1: pantalla de inicio de sesión]

Si los datos son incorrectos se muestra el mensaje "Correo o contraseña incorrectos." Si faltan datos se indican en cada campo.

[Captura 2: mensaje de credenciales incorrectas]

Cada rol llega a su vista inicial: el cliente al catálogo, el vendedor a la gestión de pedidos y el administrador a los reportes.

## 3. Registro de cliente

1. En el inicio de sesión, abrir "Regístrate como cliente".
2. Completar nombre, correo, celular, contraseña y confirmación.
3. Presionar Crear cuenta.

[Captura 3: formulario de registro]
[Captura 4: errores de validación del registro]

El registro crea siempre una cuenta de cliente.

## 4. Cliente

### 4.1 Catálogo

El catálogo permite buscar por texto, filtrar por categoría, marca y precio máximo, ordenar y mostrar solo productos con stock.

[Captura 5: catálogo con filtros]

### 4.2 Detalle de producto

Muestra precio, disponibilidad y descripción. Permite elegir la cantidad y agregar al carrito. La cantidad no puede superar el stock.

[Captura 6: detalle de producto]

### 4.3 Carrito

Permite cambiar cantidades, quitar productos y vaciar el carrito.

[Captura 7: carrito con productos]

### 4.4 Confirmar pedido

1. Presionar Continuar con el pedido.
2. Completar los datos de contacto.
3. Elegir despacho o retiro. En despacho, ingresar dirección, comuna, región y courier.
4. Elegir el método de pago. Con transferencia, ingresar el N° de operación del comprobante.
5. Presionar Confirmar pedido.

[Captura 8: formulario de pedido]
[Captura 9: errores de validación del pedido]
[Captura 10: pedido confirmado]

Si el stock cambió antes de confirmar, se muestra un mensaje y el pedido no se crea.

[Captura 11: mensaje de stock insuficiente]

### 4.5 Mis pedidos y seguimiento

[Captura 12: listado de mis pedidos]
[Captura 13: detalle de pedido con línea de seguimiento]

## 5. Vendedor

### 5.1 Gestión de pedidos

Lista todos los pedidos y permite filtrar por estado. El botón de cada fila avanza al estado siguiente. Para un despacho se debe ingresar el N° de seguimiento.

[Captura 14: gestión de pedidos]
[Captura 15: error por falta de N° de seguimiento]

### 5.2 Inventario

Permite actualizar el stock de cada producto. El vendedor no ve las acciones de crear, editar ni eliminar.

[Captura 16: inventario del vendedor]

## 6. Administrador

### 6.1 Inventario y productos

Permite crear, editar y eliminar productos, además de actualizar el stock.

[Captura 17: inventario del administrador]
[Captura 18: formulario de nuevo producto]
[Captura 19: confirmación de eliminación]

### 6.2 Usuarios

Permite crear, editar, activar y desactivar usuarios y asignar roles. No se puede desactivar al único administrador ni la propia cuenta.

[Captura 20: listado de usuarios]
[Captura 21: formulario de usuario]

### 6.3 Reportes

Muestra ventas del período, cantidad de pedidos, ticket promedio, ventas por categoría, productos más vendidos y alertas de stock.

[Captura 22: reporte de ventas]

## 7. Sesión

### 7.1 Persistencia

Al recargar la página la sesión se mantiene mientras el token esté vigente.

### 7.2 Sesión expirada o inválida

Cuando el token vence o el servidor lo rechaza, la aplicación cierra la sesión y abre el inicio de sesión con un mensaje.

[Captura 23: inicio de sesión con mensaje de sesión expirada]

### 7.3 Cierre de sesión

El botón Cerrar sesión del encabezado termina la sesión.

## 8. Acceso restringido

Si un usuario abre una vista que no corresponde a su rol, la aplicación lo lleva a su vista inicial. Si intenta una acción no permitida, el servidor la rechaza y se muestra el mensaje correspondiente.

[Captura 24: redirección al intentar abrir una vista de otro rol]
[Captura 25: mensaje de permiso denegado]

## 9. Documentación de la API

Swagger UI: http://localhost:8080/swagger-ui.html

1. Ejecutar `POST /api/auth/login`.
2. Copiar el token de la respuesta.
3. Presionar Authorize e ingresar el token.
4. Ejecutar los endpoints.

[Captura 26: Swagger con la lista de endpoints]
[Captura 27: respuesta 403 de un endpoint sin permiso]
