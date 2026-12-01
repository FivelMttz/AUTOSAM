# Arquitectura del Sistema — Autos y Motos de San Luis

## 1. Alcance
- **Activo:** FASE 1 (Core System) de `TODO.md`.
- **Diferido:** FASE 2 (Add-ons y extensiones futuras).

## 2. Estructura y Reglas de Frontend
- **Backend:** Java Spring Boot con migraciones Flyway en `src/main/resources/db/migration/` (o `db/migration/`).
- **Frontend existente:** Respetar intacto el código y vistas actuales; crear componentes o vistas nuevas solo para funcionalidades nuevas de Fase 1 que no existan.

## 3. Base de Datos y Migraciones
- Esquema gestionado por Flyway (`V1__...sql`, `V2__...sql`, etc.).
- Producción con `spring.jpa.hibernate.ddl-auto=validate`.
- Tablas principales: usuarios/roles (`ADMIN`, `VENDEDOR`), vehículos, fotos de vehículo, leads, visitas y relación lead-vehículo.

## 4. Reglas de Negocio Clave
- Máximo **25 vehículos activos** por cuenta en Plan Base.
- Máximo **3 fotografías** por vehículo en Plan Base (con compresión al subir).
- Estados excluyentes: `En el Garage`, `En el negocio`, `Asignado`, `En el taller`, `Vendido`.
- Leads agrupados por teléfono con línea de tiempo de visitas, origen obligatorio y vehículos consultados.

## 5. Seguridad y Almacenamiento Multimedia
- Autenticación y control de acceso por rol (`ADMIN` / `VENDEDOR`) en endpoints protegidos.
- Almacenamiento de archivos en ruta/volumen persistente o servicio configurado en entorno.

## 6. Despliegue en Neubox
- Empaquetado con `Dockerfile` y `docker-compose.yml`.
- Configuración de variables vía entorno (`.env` local / variables del servidor; plantilla en `.env.example`).
- Enrutamiento de subdominios, DNS y certificados SSL en Neubox.