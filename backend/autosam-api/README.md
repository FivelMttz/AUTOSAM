# Autosam API (Spring Boot 3 · Java 21)

API REST del SaaS "Autos y Motos de San Luis". Multi-tenant, JWT, PostgreSQL/H2.

> 🚧 **Desarrollo en curso — Fase 1 (Core System).**
> Arrancamos la implementación de las Funcionalidades Fundamentales descritas en
> `TODO.md` (v3.0) y `docs/arquitectura.md`. El avance por sub-módulo, decisiones
> técnicas y resultados de pruebas se registran en `BITACORA.md`.
> Alcance activo: inventario (CRUD, ciclo de vida, límites del Plan Base),
> leads/expediente único, seguridad por roles, migraciones Flyway y despliegue.

## Requisitos
- Java 21 (ya lo tienes)
- No necesitas Maven: se incluye el wrapper `./mvnw`

## Base de datos

### LOCAL (por defecto, persistente)
El perfil `dev` usa **H2 en archivo**:
`./data/autosamdb.mv.db`  (se crea solo; sobrevive reinicios)

- Consola H2: http://localhost:8080/h2-console
  - JDBC URL: `jdbc:h2:file:./data/autosamdb`
  - user: `sa`, password: (vacío)

### PRODUCCIÓN (PostgreSQL de tu server)
El perfil `prod` lee la conexión de variables de entorno:


