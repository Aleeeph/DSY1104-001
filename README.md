# Sonido Vivo

Proyecto Semestral DSY1104 Desarrollo Full Stack II, Forma B (Tienda Sonido Vivo).
Versión de la Evaluación Parcial 3 (EP3): frontend React integrado con un backend Spring Boot, base de datos MySQL,
API REST documentada en Swagger, autenticación JWT y control de acceso por roles.

## Estructura

```
.
├── backend/          API REST Spring Boot (Maven)
├── frontend/         Aplicación React + Vite
├── database/         Preparación de MySQL
├── documentacion/    ERS, integración, manual de usuario, pruebas y checklist
└── docker-compose.yml
```

## Requisitos

- JDK 17 o superior
- Maven 3.9 o superior
- Node.js 18 o superior
- MySQL 8 o Docker

## Ejecución

1. Base de datos

```
docker compose up -d
```

Sin Docker, ejecutar `database/crear-base.sql` en un MySQL local.

2. Backend (puerto 8080)

```
cd backend
mvn spring-boot:run
```

3. Frontend (puerto 5173)

```
cd frontend
npm install
npm run dev
```

Aplicación: http://localhost:5173
Swagger UI: http://localhost:8080/swagger-ui.html

## Variables de entorno del backend

| Variable | Valor por defecto | Uso |
| --- | --- | --- |
| DB_URL | jdbc:mysql://localhost:3306/sonidovivo | Conexión a la base de datos |
| DB_USER | sonidovivo | Usuario de la base de datos |
| DB_PASSWORD | sonidovivo | Contraseña de la base de datos |
| JWT_SECRET | clave de desarrollo | Clave de firma del token, mínimo 32 caracteres |
| JWT_EXPIRACION_MINUTOS | 60 | Vigencia del token |
| CORS_ORIGENES | http://localhost:5173 | Orígenes permitidos del frontend |
| SEED_HABILITADO | true | Carga de datos iniciales |

Variable del frontend: `VITE_API_URL` (por defecto `http://localhost:8080`). Ver `frontend/.env.example`.
Los valores por defecto son solo para desarrollo local.

## Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@sonidovivo.cl | Admin123 |
| Vendedor | vendedor@sonidovivo.cl | Vendedor123 |
| Cliente | cliente@sonidovivo.cl | Cliente123 |

## Autenticación en Swagger

1. Ejecutar `POST /api/auth/login` con una cuenta de demostración.
2. Copiar el valor de `token` de la respuesta.
3. Presionar Authorize e ingresar el token.

## Permisos por rol

| Recurso | Administrador | Vendedor | Cliente |
| --- | --- | --- | --- |
| Catálogo y categorías (consulta) | Sí | Sí | Sí |
| Crear, editar y eliminar productos | Sí | No | No |
| Actualizar stock | Sí | Sí | No |
| Crear pedidos | No | No | Sí |
| Ver pedidos propios | No | No | Sí |
| Ver todos los pedidos y cambiar su estado | Sí | Sí | No |
| Usuarios | Sí | No | No |
| Reportes de ventas | Sí | No | No |

Los permisos se aplican en el backend y se replican en las rutas, vistas y acciones del frontend.

## Pruebas

```
cd backend && mvn test
cd frontend && npm test
cd frontend && npm run coverage
```

El backend se prueba con JUnit y MockMvc sobre H2 en memoria. El frontend con Vitest y React Testing Library
sobre una API simulada. El registro de ejecución está en `documentacion/pruebas-de-integracion.md`.

## Documentación

| Archivo | Contenido |
| --- | --- |
| documentacion/ERS-actualizada.md | Requerimientos, roles, rutas y decisiones de la versión EP3 |
| documentacion/integracion-frontend-backend.md | Arquitectura, flujo REST, sesión, configuración y ejecución |
| documentacion/manual-de-usuario.md | Manual de usuario con capturas |
| documentacion/pruebas-de-integracion.md | Casos de prueba y registro de ejecución |
| documentacion/checklist-EP3.md | Lista de verificación de la entrega |
| documentacion/ERS-inicial.md, checklist-EP2.md | Documentos de la EP2 |

## Versión evaluada

La entrega se identifica con el tag `ep3-entrega`:

```
git tag ep3-entrega
git push origin ep3-entrega
```
