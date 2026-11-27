# Lista de verificación de entrega EP3

## A. Artefactos
- [ ] Repositorio público con las carpetas frontend y backend identificadas
- [ ] Tag `ep3-entrega` publicado
- [ ] ZIP del frontend sin `node_modules`
- [ ] ZIP del backend sin `target`
- [ ] Manual de usuario con capturas insertadas
- [ ] Documento de integración
- [ ] Video demostrativo grupal
- [ ] Entrega individual registrada en AVA con enlaces y archivos

## B. Ejecución
- [ ] `docker compose up -d` inicia MySQL
- [ ] `mvn spring-boot:run` inicia el backend sin errores
- [ ] `npm install` y `npm run dev` inician el frontend
- [ ] Swagger accesible en `/swagger-ui.html`
- [ ] Datos de demostración cargados

## C. Pruebas
- [ ] `mvn test` sin fallos
- [ ] `npm test` sin fallos
- [ ] `npm run coverage` revisado
- [ ] Pruebas manuales registradas en `pruebas-de-integracion.md`

## D. Contenido del video
- [ ] Login con los tres roles
- [ ] CRUD de productos desde el frontend y Swagger
- [ ] Pedido con descuento de stock
- [ ] Dos roles con permisos distintos y respuesta ante acceso no autorizado
- [ ] Sesión conservada tras recargar
- [ ] Sesión expirada o inválida

## E. Seguridad de la entrega
- [ ] Sin contraseñas ni secretos reales en el repositorio, capturas o video
- [ ] `JWT_SECRET` y credenciales de base de datos fuera del código en cualquier uso fuera del entorno local

## F. Defensa
- [ ] Cada integrante puede explicar: modelos y persistencia, API REST y Swagger, flujo de integración, JWT y roles, sesión, control de acceso
