# Sonido Vivo · Proyecto Semestral DSY1104 (Forma B)

Front-End React de la tienda de instrumentos y equipos musicales **Sonido Vivo** (Viña del Mar).
Corresponde a la **Parcial 2 (EP2)**: React + Vite, componentes reutilizables, props/state, React Router,
Bootstrap responsivo, datos y CRUD simulados (localStorage) y pruebas con Vitest + React Testing Library.

```
proyecto-semestral/
├── frontend/        Aplicación React + Vite (esta entrega)
├── documentacion/   Contexto, requerimientos, decisiones y checklist EP2
└── README.md
```
(`backend/` y `database/` se incorporarán en la Parcial 3.)

## Ejecución

Requisitos: Node.js 18 o superior.

```bash
cd frontend
npm install
npm run dev        # abre http://localhost:5173
```

Otros comandos:

| Comando | Qué hace |
| --- | --- |
| `npm test` | Ejecuta todas las pruebas (Vitest + React Testing Library) |
| `npm run coverage` | Pruebas + informe de cobertura (consola y `coverage/index.html`) |
| `npm run build` | Genera la carpeta `dist/` |
| `npm run preview` | Sirve `dist/` en local para revisar la versión compilada |

> Nota: los navegadores bloquean los scripts de tipo módulo al abrir `index.html` con doble clic (`file://`).
> Por eso la aplicación se ejecuta con `npm run dev` o `npm run preview`. No se entrega `node_modules`.

## Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@sonidovivo.cl | Admin123 |
| Vendedor | vendedor@sonidovivo.cl | Vendedor123 |
| Cliente | cliente@sonidovivo.cl | Cliente123 |

Los datos (productos, usuarios, pedidos, carrito, sesión) se guardan en `localStorage`.
Para volver al estado inicial: DevTools → Application → Local Storage → borrar las claves `sv_*`.

## Funcionalidades por rol

- **Público:** solo `/login` y `/registro` (el registro crea siempre un Cliente). Todo lo demás exige sesión.
- **Cliente:** catálogo con filtros, detalle de producto, carrito, confirmación de pedido (despacho o retiro, pago por transferencia o en tienda), historial y seguimiento de sus pedidos (En preparación → Despachado → Entregado), ubicación de la tienda.
- **Vendedor:** gestión de pedidos (avanzar estado, registrar N° de seguimiento) e inventario (actualizar stock).
- **Administrador:** todo lo anterior + CRUD de productos, usuarios (crear, editar, desactivar, asignar rol) y reporte de ventas por período con alertas de stock.

## Estructura de `frontend/src`

```
components/   Layout, Header, Footer, ProtectedRoute, FormField, ProductCard, StockBadge, EstadoPedido, ProductoForm, UsuarioForm
pages/        Login, Registro, Catalogo, ProductoDetalle, Carrito, Checkout, MisPedidos, PedidoDetalle,
              GestionPedidos, Inventario, Usuarios, Reportes, Ubicacion, NoEncontrado
context/      AuthContext (sesión y roles), CartContext (carrito por usuario)
services/     productService, userService, authService, orderService (fuente de datos simulada)
utils/        validators, cart (lógica pura), format, storage, categorias, regiones
data/         productos.seed.js (51 productos del Excel entregado + 10 categorías)
__tests__/    pruebas unitarias y de interacción
```

La capa `services/` concentra todo el acceso a datos: en la Parcial 3 se reemplazará por llamadas a la API REST
sin cambiar las páginas.

Más detalle en `documentacion/`.
