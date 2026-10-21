# Sonido Vivo · Documentación inicial (EP2)

DSY1104 · Desarrollo Full Stack II · Forma B – Tienda Sonido Vivo

## 1. Contexto

Sonido Vivo vende instrumentos, equipos de sonido y accesorios (340 referencias; se trabajó con la muestra de 51
productos y 10 categorías del Excel entregado). Hoy atiende por WhatsApp/Instagram, controla el inventario en Excel y
registra ventas en cuadernos. Problemas: mensajes sin respuesta, catálogo desactualizado, stock desfasado, doble venta
del mismo producto y falta de historial por cliente.

## 2. Objetivos de la solución (EP2)

1. Catálogo consultable por el cliente, con precio y disponibilidad actualizada.
2. Pedido formal en línea con despacho o retiro, pago y seguimiento.
3. Vendedores y dueño con visibilidad del stock y de los pedidos.
4. Stock que se descuenta automáticamente al confirmar un pedido.
5. Resumen de ventas por período para el dueño.

## 3. Roles (RBAC)

| Rol | Puede | No puede |
| --- | --- | --- |
| Administrador | Todo: usuarios, productos, pedidos, inventario, reportes | — |
| Vendedor | Ver/actualizar estado de pedidos y stock | Gestionar usuarios, crear/eliminar productos, ver reportes |
| Cliente | Ver catálogo, comprar, ver sus propios pedidos | Ver pedidos de otros clientes, acceder a vistas de gestión |

Regla de seguridad: ninguna vista es accesible sin sesión, salvo `/login` y `/registro`.

## 4. Requerimientos funcionales

| Id | Requerimiento | Vista |
| --- | --- | --- |
| RF-01 | Iniciar sesión y cerrar sesión | Login, Header |
| RF-02 | Registro público de clientes | Registro |
| RF-03 | Consultar catálogo con búsqueda, categoría, marca, precio máximo, orden y solo con stock | Catálogo |
| RF-04 | Ver detalle y disponibilidad de un producto | Detalle |
| RF-05 | Carrito: agregar, cambiar cantidad (tope = stock), quitar, vaciar | Carrito |
| RF-06 | Confirmar pedido con despacho o retiro y pago | Checkout |
| RF-07 | Descuento automático de stock y validación de stock al confirmar | orderService |
| RF-08 | Historial y seguimiento de pedidos del cliente | Mis pedidos, Detalle de pedido |
| RF-09 | Gestionar estado de pedidos y N° de seguimiento | Gestión de pedidos |
| RF-10 | Consultar y actualizar stock | Inventario |
| RF-11 | CRUD de productos (administrador) | Inventario |
| RF-12 | CRUD de usuarios, desactivar y asignar roles (administrador) | Usuarios |
| RF-13 | Resumen de ventas por período, por categoría y productos más vendidos; alertas de stock | Reportes |
| RF-14 | Ver ubicación de la tienda / punto de retiro y cómo llegar | Ubicación |

## 5. Vistas y rutas

| Ruta | Vista | Acceso |
| --- | --- | --- |
| `/login`, `/registro` | Autenticación | Público |
| `/catalogo`, `/producto/:codigo`, `/pedido/:id`, `/ubicacion` | Catálogo, detalle, pedido, tienda | Autenticado (el pedido solo es visible para su dueño o personal) |
| `/carrito`, `/checkout`, `/mis-pedidos` | Compra y seguimiento | Cliente |
| `/gestion/pedidos`, `/gestion/inventario` | Operación de tienda | Vendedor, Administrador |
| `/admin/usuarios`, `/admin/reportes` | Administración | Administrador |

## 6. Formularios y su justificación

| Formulario | Funcionalidad que lo justifica | Campos y validaciones |
| --- | --- | --- |
| Login | RF-01 | Correo (formato), contraseña (obligatoria); mensaje de credenciales incorrectas o cuenta desactivada |
| Registro | RF-02 | Nombre (≥3), correo, celular chileno, contraseña (≥8, letras y números), confirmación |
| Filtros del catálogo | RF-03 | Texto, categoría, marca, precio máximo, orden, solo con stock |
| Agregar al carrito | RF-05 | Cantidad entera ≥1 y ≤ stock disponible |
| Checkout | RF-06 | Contacto (nombre, celular, correo); entrega (despacho: dirección, comuna, región, courier; retiro: sin campos extra); pago (transferencia con N° de operación, o pago en tienda solo con retiro) |
| Actualizar stock | RF-10 | Entero ≥0 |
| Producto | RF-11 | Código (2 letras + 3 números, único), categoría, nombre, marca, modelo, stock ≥0, precio >0, descripción |
| Usuario | RF-12 | Nombre, correo único, celular opcional, rol, contraseña (obligatoria al crear, opcional al editar) |
| Avance de estado de pedido | RF-09 | N° de seguimiento (≥5 caracteres) solo cuando un despacho pasa a Despachado |
| Período de reporte | RF-13 | Fechas desde/hasta (desde ≤ hasta) |

## 7. Decisiones y supuestos (explicables en la defensa)

- **Datos:** el catálogo se carga desde `productos.seed.js`, generado del Excel entregado, y se persiste en `localStorage` para simular CRUD. Los pedidos de ejemplo (PV-0001 a PV-0004) existen solo para que historial y reportes no estén vacíos.
- **Estados del pedido:** los tres que indica el caso (En preparación, Despachado, Entregado), con avance secuencial. En un retiro, “Despachado” equivale a “listo para retiro” y no pide N° de seguimiento.
- **Costo de envío (supuesto):** $5.990 por despacho, gratis desde $150.000; retiro en tienda $0. Los precios del Excel se consideran con IVA incluido.
- **Pago (supuesto):** el caso describe transferencia con comprobante; se simula pidiendo el N° de operación. El pago en tienda se permite solo al retirar.
- **Stock bajo (supuesto):** ≤3 unidades se muestra como “Últimas unidades”; 0 como “Agotado”.
- **Doble venta:** al confirmar se vuelve a validar el stock actual y el descuento es atómico (si un producto no alcanza, no se descuenta ninguno). En Parcial 3 esto pasará a una transacción en el backend.
- **Seguridad en EP2:** la contraseña se guarda con un hash simulado y la sesión en `localStorage`; **no es seguro** y solo representa el flujo. En Parcial 3 se reemplaza por autenticación con token y BCrypt en Spring Boot.
- **Mapa (supuesto):** la dirección y coordenadas de la tienda son referenciales (Viña del Mar); el mapa usa OpenStreetMap embebido. Pendiente integrar Leaflet y confirmar la dirección real.
- **Navegación:** `HashRouter` para que `dist/` pueda servirse desde cualquier carpeta.
- **Imágenes:** el Excel no trae fotos; cada categoría usa un ícono.

## 8. Alcance diferido

Parcial 3: backend Spring Boot (microservicios), API REST, MySQL, JWT y roles reales, Docker, AWS y Leaflet.
