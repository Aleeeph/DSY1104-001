# Integración frontend y backend

DSY1104 Desarrollo Full Stack II. EP3. Sonido Vivo.

## 1. Arquitectura

```
Navegador (React + Vite, :5173)
    |  HTTP + JSON, encabezado Authorization: Bearer <token>
    v
API REST Spring Boot (:8080)
    |  Filtro JWT -> Reglas de acceso -> Controlador -> Servicio -> Repositorio
    v
MySQL (:3306)
```

| Capa | Tecnología |
| --- | --- |
| Frontend | React 18, React Router (HashRouter), Bootstrap 5, Vite |
| Backend | Spring Boot 3.3, Spring Web, Spring Data JPA, Spring Security, Bean Validation |
| Autenticación | JWT HS256 (jjwt 0.12), contraseñas con BCrypt |
| Documentación de API | springdoc-openapi (Swagger UI) |
| Base de datos | MySQL 8 (H2 en las pruebas) |

## 2. Componentes

### Backend (`backend/src/main/java/cl/sonidovivo`)

| Paquete | Contenido |
| --- | --- |
| config | SecurityConfig (reglas de acceso, CORS), OpenApiConfig, DataInitializer (datos iniciales) |
| security | JwtService (emisión y lectura de tokens), JwtAuthFilter (autenticación por solicitud), UsuarioActual |
| controller | AuthController, ProductoController, UsuarioController, PedidoController, ReporteController |
| service | AuthService, ProductoService, UsuarioService, PedidoService, ReporteService (reglas de negocio) |
| repository | Interfaces Spring Data JPA |
| model | Entidades: Usuario, Categoria, Producto, Pedido, PedidoItem, PedidoHistorial; enums Rol y EstadoPedido |
| dto | Objetos de solicitud y respuesta con validaciones |
| exception | NegocioException y ManejadorExcepciones (formato único de error) |

### Frontend (`frontend/src`)

| Carpeta | Contenido |
| --- | --- |
| services/apiClient.js | Llamadas fetch, encabezado Authorization, traducción de errores a ApiError, aviso de sesión inválida |
| services/*Service.js | Una función por endpoint; validación previa de formularios |
| context/AuthContext.jsx | Estado de sesión, persistencia, validación al cargar, vencimiento |
| context/CartContext.jsx | Carrito por usuario en localStorage |
| components/ProtectedRoute.jsx | Restricción de rutas por rol |
| hooks/useCarga.js | Carga de datos con estados de carga y error |
| pages/ | Vistas por caso de uso |

## 3. Flujo REST

### 3.1 Inicio de sesión

1. El formulario valida los campos en el cliente (`utils/validators.js`).
2. `POST /api/auth/login` con `{ email, password }`.
3. El backend compara la contraseña con el hash BCrypt y emite un JWT con subject (id), email, rol, nombre y vencimiento.
4. El frontend guarda `sv_token` y `sv_usuario` en localStorage y redirige según el rol.

### 3.2 Solicitud autenticada

1. `apiClient` lee `sv_token` y envía `Authorization: Bearer <token>`.
2. `JwtAuthFilter` valida firma y vigencia, busca al usuario por id y comprueba que esté activo.
3. El rol efectivo se toma de la base de datos, no del token. Un cambio de rol o una desactivación aplican de inmediato.
4. `SecurityConfig` evalúa la regla del endpoint. Sin sesión responde 401. Con sesión sin permiso responde 403.

### 3.3 Confirmación de un pedido

1. Checkout valida el formulario y llama a `POST /api/pedidos` con los códigos y cantidades del carrito y los datos de entrega y pago.
2. `PedidoService.crear` se ejecuta en una transacción: valida datos, bloquea los productos (`PESSIMISTIC_WRITE`), comprueba el stock, descuenta unidades, calcula envío y total con los precios del catálogo y registra el estado inicial.
3. Si falta stock responde 409 y no se descuenta ningún producto.
4. El frontend vacía el carrito y abre el detalle del pedido.

## 4. Autenticación, sesión y roles

| Aspecto | Implementación |
| --- | --- |
| Token | JWT HS256, vigencia configurable (60 minutos por defecto) |
| Almacenamiento | localStorage: `sv_token`, `sv_usuario` |
| Persistencia | Al recargar, `AuthProvider` lee la sesión guardada y la valida con `GET /api/auth/me` |
| Token vencido localmente | `leerSesion` descarta el token y limpia el almacenamiento |
| Token rechazado por el backend | Respuesta 401 con token: `apiClient` avisa al contexto, que cierra la sesión y guarda el motivo; el login lo muestra |
| Vencimiento durante el uso | Temporizador en `AuthProvider` cierra la sesión a la hora de expiración |
| Cierre en otra pestaña | Evento `storage` sincroniza el cierre |
| Cierre de sesión | Borra token y usuario |

## 5. Control de acceso

### 5.1 Endpoints

| Método y ruta | Acceso |
| --- | --- |
| POST /api/auth/login, POST /api/auth/registro | Público |
| GET /api/auth/me | Autenticado |
| GET /api/productos, GET /api/productos/{codigo}, GET /api/categorias | Autenticado |
| POST, PUT, DELETE /api/productos | Administrador |
| PATCH /api/productos/{codigo}/stock | Administrador, Vendedor |
| /api/usuarios/** | Administrador |
| /api/reportes/** | Administrador |
| POST /api/pedidos, GET /api/pedidos/mis | Cliente |
| GET /api/pedidos | Administrador, Vendedor |
| GET /api/pedidos/{codigo} | Autenticado; el cliente solo accede a sus pedidos (403 en otro caso) |
| PATCH /api/pedidos/{codigo}/estado | Administrador, Vendedor |
| /v3/api-docs, /swagger-ui | Público |

### 5.2 Rutas del frontend

| Ruta | Acceso |
| --- | --- |
| /login, /registro | Público |
| /catalogo, /producto/:codigo, /pedido/:id, /ubicacion | Autenticado |
| /carrito, /checkout, /mis-pedidos | Cliente |
| /gestion/pedidos, /gestion/inventario | Vendedor, Administrador |
| /admin/usuarios, /admin/reportes | Administrador |

`ProtectedRoute` redirige al login sin sesión y al inicio del rol cuando el rol no corresponde. El menú y los botones de acción
(editar, eliminar, crear) se muestran según el rol. La restricción efectiva es la del backend.

## 6. Formato de errores

```json
{
  "estado": 400,
  "mensaje": "Revisa los datos ingresados.",
  "errores": { "email": "El correo no tiene un formato válido." },
  "fecha": "2026-11-25T15:00:00Z"
}
```

| Código | Uso |
| --- | --- |
| 400 | Validación de datos |
| 401 | Sin token, token inválido, vencido o cuenta desactivada; credenciales incorrectas en el login |
| 403 | Rol sin permiso, pedido de otro cliente, cuenta desactivada en el login |
| 404 | Recurso inexistente |
| 409 | Conflicto de negocio: código o correo repetido, stock insuficiente, estado de pedido inválido |

El frontend muestra `mensaje` y asigna `errores` a los campos del formulario.

## 7. Modelo de datos

```
usuarios 1 --- N pedidos 1 --- N pedido_items
categorias 1 --- N productos      pedidos 1 --- N pedido_historial
```

`pedido_items` copia nombre, categoría y precio del producto al momento de la compra. No tiene clave foránea a `productos`,
de modo que eliminar un producto no altera pedidos anteriores.

## 8. Configuración

Variables del backend y del frontend: ver `README.md`. El secreto JWT debe tener al menos 32 caracteres; en caso contrario
el backend no inicia. CORS acepta solo los orígenes de `CORS_ORIGENES`.

## 9. Pasos para ejecutar

1. `docker compose up -d`
2. `cd backend && mvn spring-boot:run`
3. `cd frontend && npm install && npm run dev`
4. Abrir http://localhost:5173 e iniciar sesión con una cuenta de demostración.
5. Abrir http://localhost:8080/swagger-ui.html para probar los endpoints.

## 10. Decisiones técnicas

| Decisión | Motivo |
| --- | --- |
| Rol leído desde la base de datos en cada solicitud | Un cambio de rol o una desactivación aplican sin esperar al vencimiento del token |
| El servidor calcula precios, envío y total | El cliente no puede alterar montos |
| Bloqueo pesimista al descontar stock | Evita la doble venta del mismo producto |
| Token en localStorage | Simplicidad. Queda expuesto a XSS; una alternativa es cookie HttpOnly con protección CSRF |
| Reportes calculados en el backend | Un solo origen de cálculo, con zona horaria America/Santiago |
| `ddl-auto=update` | Adecuado para el entorno de evaluación; en producción se usarían migraciones versionadas |
