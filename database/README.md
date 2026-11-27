# Base de datos

Motor: MySQL 8. Nombre de la base: `sonidovivo`.

## Inicialización

Opción A, con Docker:

```
docker compose up -d
```

Opción B, con MySQL instalado: ejecutar `crear-base.sql` como usuario con privilegios de administración.

Las tablas se crean al iniciar el backend. Los datos de demostración (3 usuarios, 10 categorías, 51 productos
y 4 pedidos) se cargan solo si las tablas están vacías. La semilla del catálogo está en
`backend/src/main/resources/seed/productos.json`.

## Reinicio de datos

```
docker compose down -v
docker compose up -d
```

## Tablas

| Tabla | Contenido |
| --- | --- |
| usuarios | Cuentas con rol y contraseña en BCrypt |
| categorias | Categorías del catálogo |
| productos | Productos con stock y precio; clave primaria `codigo` |
| pedidos | Cabecera del pedido: cliente, entrega, pago, estado, totales |
| pedido_items | Líneas del pedido con copia de nombre, categoría y precio |
| pedido_historial | Estados alcanzados por cada pedido con su fecha |
