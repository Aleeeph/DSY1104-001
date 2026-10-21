# Checklist de entrega EP2

## A. Ejecución del proyecto
- [x] El proyecto no incluye `node_modules` (ver `.gitignore`).
- [ ] `npm install` sin errores — **verificar en tu equipo antes de entregar**.
- [ ] `npm run dev` inicia la aplicación — **verificar en tu equipo**.
- [x] Rutas protegidas y 404 definidas; no hay enlaces a vistas inexistentes.

## B. React y estructura
- [x] React + Vite.
- [x] Separación `pages/`, `components/`, `context/`, `services/`, `utils/`.
- [x] Header, Footer y Layout reutilizables (`components/Layout.jsx`).
- [x] Props y state (FormField, ProductCard, formularios controlados, contextos).
- [x] React Router con rutas por rol (`ProtectedRoute`).

## C. Funcionalidad y formularios
- [x] Catálogo, carrito, pedido, seguimiento, gestión de pedidos, inventario, usuarios y reportes.
- [x] Validaciones con mensajes comprensibles (`utils/validators.js`).
- [x] Datos y CRUD simulados con `localStorage` (`services/`).

## D. Diseño responsivo
- [x] Bootstrap 5; menú hamburguesa en móvil; tablas dentro de `table-responsive`.
- [ ] Probar cada vista a 360 px, 768 px y 1280 px (DevTools) antes del video.

## E. Testing
- [x] Vitest + React Testing Library configurados (`vite.config.js`, `src/setupTests.js`).
- [x] 50 pruebas en 5 archivos: validaciones/lógica, componentes e interacciones; con `vi.fn()` y `vi.spyOn`.
- [ ] Ejecutar `npm test` y `npm run coverage` y preparar el análisis de cobertura.

Nombre del ZIP: `DSY1104-00X-GXX-EP2.zip` (ejemplo: `DSY1104-001-G03-EP2.zip`).
