-- Preparación manual de MySQL (alternativa a docker-compose).
-- Las tablas las crea Hibernate al iniciar el backend (spring.jpa.hibernate.ddl-auto=update)
-- y los datos iniciales los carga DataInitializer cuando las tablas están vacías.

CREATE DATABASE IF NOT EXISTS sonidovivo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'sonidovivo'@'%' IDENTIFIED BY 'sonidovivo';
GRANT ALL PRIVILEGES ON sonidovivo.* TO 'sonidovivo'@'%';
FLUSH PRIVILEGES;
java -version