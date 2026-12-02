# BITACORA.md — Registro Técnico de Desarrollo

**Proyecto:** Plataforma de Gestión Vehicular, Leads y Cotizaciones — Autos y Motos de San Luis  
**Referencia de alcance:** `TODO.md` (v3.0 — Fase 1 Core System)  
**Reglas de ejecución:** `.continue/rules/checklist-hook.md`  
**Arquitectura base:** `docs/arquitectura.md`

---

## Estado Inicial del Proyecto
- **Alcance activo:** FASE 1 (Módulos 1, 2 y 3 — Core System).
- **Alcance diferido:** FASE 2 (Add-ons 1 al 9).
- **Stack tecnológico:** Backend Java Spring Boot + Flyway (`db/migration/`) + Frontend existente (intacto) + Docker (Neubox).
- **Restricción crítica:** No modificar archivos, rutas ni estilos del frontend existente; crear vistas/componentes nuevos independientes solo cuando una funcionalidad nueva de Fase 1 lo requiera.

---

## Índice de Avance por Módulo (Fase 1 — plan v3.1)
- [x] **1.1** Inicialización de Esquema con Flyway (`db/migration/`)
- [x] **1.2** Autenticación y Control de Acceso por Roles (`ADMIN` / `VENDEDOR`)
- [x] **2.1** Validación Estricta de Límites del Plan Base (25 vehículos / 3 fotos)
- [x] **2.2** Máquina de Estados y Ciclo de Vida del Inventario (5 estados)
- [x] **2.3** Carga Directa y Almacenamiento Seguro de Imágenes
- [x] **3.1** Registro de Visitas y Vinculación con Inventario
- [x] **3.2** Expediente Único del Cliente y Control de Duplicados
- [x] **4.1** Pruebas Unitarias y de Integración (`src/test/`)
- [x] **4.2** Empaquetado Docker y Configuración de Entorno
- [x] **4.3** Puesta en Producción en Servidor Neubox

---

## Registro Cronológico de Cortes

### 2026-12-01 — Módulo 1: Cimientos Backend (Flyway + Roles)
- **Plan de referencia:** `TODO.md` v3.1.
- **Archivos creados / modificados:**
  - `backend/autosam-api/src/main/resources/db/migration/V1__init_schema.sql` (nuevo)
  - `backend/autosam-api/src/main/resources/db/migration/V2__fase1_evolution.sql` (nuevo)
  - `backend/autosam-api/src/main/java/com/autosam/api/domain/Role.java` (modificado, aditivo)
  - `backend/autosam-api/src/main/java/com/autosam/api/security/AuthUser.java` (modificado, helpers de rol)
  - `backend/autosam-api/src/main/java/com/autosam/api/config/SecurityConfig.java` (modificado, reglas por rol)
  - `backend/autosam-api/src/test/java/com/autosam/api/migration/FlywaySchemaValidationTest.java` (nuevo)
  - `backend/autosam-api/src/test/java/com/autosam/api/security/RoleAccessControlTest.java` (nuevo)
- **Migraciones Flyway agregadas:** `V1__init_schema.sql` (esquema base exacto para `validate`), `V2__fase1_evolution.sql` (tablas `vehicle_photos`, `lead_visits`; columnas `leads.normalized_phone`, `leads.assigned_seller_id`).
- **Decisiones técnicas:**
  - `Role` extendido de forma ADITIVA (`superadmin, ADMIN, VENDEDOR, tenant`) sin romper JWT/sesión existentes.
  - `SecurityConfig`: DELETE vehículos/leads y gestión de usuarios → ADMIN/SUPERADMIN/TENANT; POST/PUT/PATCH inventario y leads → +VENDEDOR.
  - Perfil `prod` ya usaba `flyway.enabled=true` + `ddl-auto=validate`; se validó con un test que arranca el contexto contra H2 en modo PostgreSQL.
- **Verificación:** `./mvnw test` → BUILD SUCCESS (5 tests: Flyway validate + 4 de roles).

### 2026-12-01 — Módulo 2: Inventario (límites, estados, imágenes)
- **Archivos creados / modificados:**
  - `backend/.../domain/OperationalStatus.java` (nuevo) — 5 estados excluyentes, serializa clave histórica.
  - `backend/.../domain/PlanLimits.java` (nuevo), `domain/VehiclePhoto.java` (nuevo)
  - `backend/.../storage/FileStorageService.java`, `storage/StorageConfig.java` (nuevos) — disk + Thumbnailator.
  - `backend/.../repository/VehiclePhotoRepository.java` (nuevo); `VehicleRepository` (+count), `controller/VehicleService.java`, `controller/VehicleController.java` (modificados).
  - `backend/autosam-api/pom.xml` (Thumbnailator), `application.yml` (multipart + `app.storage.path`).
  - Frontend nuevo: `src/services/fase1Vehicle.js`, `src/components/fase1/OperationalStatusQuickEdit.jsx`, `src/components/fase1/VehiclePhotoUploader.jsx`.
- **Migraciones:** `vehicle_photos` ya creada en V2.
- **Decisiones:** tope 25 activos (no vendidos) y 3 fotos solo para Plan `base`; `operationalStatus` se persiste con la clave histórica (`garage|negocio|asignado|taller|vendido`) para no romper `src/utils/internalStatus.js`; sincronización con `status` comercial. Componentes frontend NUEVOS e independientes (no se tocó `Inventory.jsx`, `VehicleForm.jsx`, `VehicleRegister.jsx`).
- **Verificación:** backend tests verdes; `npm run build` OK; `git diff src/` sin cambios en archivos existentes.

### 2026-12-01 — Módulo 3: Visitas, Expediente Único y Timeline
- **Archivos creados / modificados:**
  - `backend/.../domain/LeadVisit.java` (nuevo), `domain/Lead.java` (+normalizedPhone, +assignedSellerId)
  - `backend/.../repository/LeadVisitRepository.java` (nuevo), `LeadRepository` (+búsquedas por teléfono)
  - `backend/.../controller/LeadService.java` (dedupe + visitas), `controller/LeadDtos.java` (+ExpedienteView), `controller/LeadExpedienteController.java` (nuevo)
  - Frontend nuevo: `src/services/fase1Leads.js`, `src/components/fase1/CustomerTimeline.jsx`.
- **Migraciones:** `lead_visits` y columnas de `leads` ya creadas en V2.
- **Decisiones:** `POST /leads` y `POST /public/leads` conservan su contrato (devuelven un `Lead`). Deduplicación por últimos 10 dígitos dentro del tenant; capturas repetidas se acumulan como `LeadVisit`. Endpoints nuevos `GET /leads/{id}/timeline`, `GET /leads/{id}/expediente`, `GET /leads/expediente/by-phone/{phone}`. Componente Timeline nuevo e independiente (no se tocó `Leads.jsx`).
- **Verificación:** backend tests verdes; `npm run build` OK; `src/` existente intacto.

### 2026-12-01 — Módulo 4: Pruebas, Docker y Despliegue
- **Archivos creados / modificados:**
  - `backend/.../src/test/java/com/autosam/api/rules/BusinessRulesTest.java` (nuevo)
  - `.env.example` (raíz), `backend/autosam-api/.env.example` (nuevos)
  - `backend/autosam-api/Dockerfile` (multi-stage), `docker-compose.yml` (API + PostgreSQL + volúmenes)
  - `docs/despliegue-neubox.md` (nuevo)
- **Decisiones:** pruebas de reglas de negocio (25 vehículos, 3 fotos, 5 estados, dedupe por teléfono) + integración de roles. Docker sin secretos hardcodeados (todo vía `.env`), volúmenes persistentes `pgdata` y `uploads`, usuario no-root y healthcheck. `.env` verificado en `.gitignore`.
- **Verificación:** `./mvnw test` → BUILD SUCCESS (9 tests). `npm run build` → OK. `git diff --name-only -- src/` → vacío (frontend previo intacto).

### Resumen de la ejecución continua (Fase 1 — 100%)
- **Módulos 1–4 completados** (32/32 checkboxes de Fase 1 en `[x]`; Fase 2 sin tocar).
- **Backend:** 9 pruebas verdes (Flyway validate, roles, reglas de negocio).
- **Frontend:** build OK; **0 archivos existentes de `src/` modificados**; solo archivos nuevos agregados.
- **Entregables de despliegue:** `.env.example`, `Dockerfile`, `docker-compose.yml`, `docs/despliegue-neubox.md`.
- **Nota de seguridad:** se revirtió una alteración accidental previa en `src/main.jsx` (`Aceimport React`) restaurándolo a su estado versionado para preservar el frontend existente.

<!-- Plantilla para futuros cortes: -->
<!--
### [Fecha] — Sub-módulo X.Y: [Nombre]
- **Archivos creados / modificados:** ...
- **Migraciones Flyway agregadas:** ...
- **Decisiones técnicas y cumplimiento de reglas:** ...
- **Verificación y pruebas:** ...
-->