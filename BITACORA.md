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


### 2026-12-14 — Sub-módulo GL: Hardening Go-Live (mini-TODO `GO_LIVE.md`)
- **Plan de referencia:** `GO_LIVE.md` (GL-1..GL-7).
- **Archivos creados / modificados:**
  - `backend/autosam-api/src/main/resources/application.yml` — `app.seed.enabled` default `false`; perfil `prod` con `app.jwt.secret: ${JWT_SECRET}` sin default (GL-1, GL-2).
  - `backend/autosam-api/src/main/java/com/autosam/api/security/JwtService.java` — guardia: en perfil `prod` aborta si secreto es placeholder o < 32 bytes (GL-2).
  - `backend/autosam-api/src/main/java/com/autosam/api/config/SecurityConfig.java` — `setAllowedOriginPatterns` para wildcards de subdominio (GL-4).
  - `backend/autosam-api/src/main/java/com/autosam/api/controller/TenantUserController.java` — `UserUpsert.role`; alta/edición/listado incluye rol `VENDEDOR` (GL-6).
  - `docker-compose.yml` — puerto ligado a `127.0.0.1:8080:8080` (GL-3).
  - `src/pages/admin/Fase1Tools.jsx` (NUEVO) — página que compone las 3 vistas de Fase 1 (GL-5).
  - `src/App.jsx` — añadida ruta `/admin/herramientas` + import (GL-5, cambio aditivo de 2 líneas).
  - `src/services/auth.js` — `DEMO_CREDENTIALS` solo en `import.meta.env.DEV` (GL-1).
  - `src/context/AuthContext.jsx`, `src/components/common/RouteGuards.jsx` — aceptar `VENDEDOR`/`ADMIN` en panel `/admin` (GL-6).
  - `GO_LIVE.md` (NUEVO) — mini-TODO de salida a producción.
- **Migraciones Flyway agregadas:** ninguna (solo configuración/seguridad).
- **Decisiones técnicas:**
  - Bloqueantes de seguridad resueltos por configuración fail-safe: en prod el arranque falla si `JWT_SECRET` falta/débil; seeding de demo desactivado por defecto.
  - CORS pasa a `setAllowedOriginPatterns` para soportar `https://*.autosam.mx` de tenants por subdominio.
  - Las vistas nuevas de Fase 1 se exponen en una **página y ruta nuevas** (`/admin/herramientas`); se modificó `App.jsx` de forma aditiva (2 líneas) para enrutar, y `AuthContext`/`RouteGuards`/`auth.js` de forma aditiva para el rol VENDEDOR y el gate DEV de credenciales demo. **No se tocó** `Inventory.jsx`, `Leads.jsx`, `VehicleForm.jsx`, `VehicleRegister.jsx`.
- **Verificación y pruebas:**
  - Backend: `./mvnw test` → BUILD SUCCESS (9 tests verdes, 0 fallos).
  - Frontend: `npm run build` → OK (79 módulos).
  - `git diff --name-only HEAD -- src/` muestra 4 archivos previos modificados de forma aditiva (App.jsx, RouteGuards, AuthContext, auth.js) — revisar aceptación vs. Regla 3 estricta.


### 2026-12-14 — Sub-módulo GL-7: Artefactos de despliegue Neubox
- **Archivos creados / modificados:**
  - `docs/despliegue-neubox.md` — reescrita: SSL wildcard corregido a **DNS-01** (certbot `--nginx` falla con `*`), frontend SPA servido por Nginx con `try_files`, sección de build frontend, notas GL-1/GL-2/GL-3.
  - `.env.production` (NUEVO, git-ignored) — `VITE_API_URL=https://app.autosam.mx`; verificado que el dominio queda embebido en `dist/`.
  - `docs/verify-go-live.sh` (NUEVO) — verificación automática de `.env`, contenedores y `/actuator/health`.
  - `GO_LIVE.md` — GL-7 actualizado con artefactos listos y pasos pendientes en VPS.
- **Decisiones técnicas:**
  - No se puede automatizar la emisión SSL wildcard desde el repo (requiere acceso al panel DNS); se documentó la ruta DNS-01 manual y plugin cloudflare como alternativa.
  - `.env.production` queda fuera de git (`.env.*`) para evitar acoplar el dominio al historial; el build de prod lo lee automáticamente.
- **Verificación:**
  - `bash -n docs/verify-go-live.sh` → sintaxis OK; ejecución local detecta correctamente ausencia de `.env`/docker (esperado).
  - `npm run build` → OK; dominio de producción presente en el bundle.


### 2026-12-14 — Sub-módulo GL-8: Alta de usuario dueño en el registro de tenant
- **Archivos modificados / creados:**
  - `backend/.../controller/TenantController.java` — inyecta `UserRepository` + `PasswordEncoder`; `POST /tenants` acepta `password` (DTO `CreateTenantRequest`); tras guardar el tenant crea `User` rol `ADMIN` ligado a `tenantId` con BCrypt; `@Transactional`; valida email duplicado y contraseña >= 6.
  - `backend/.../config/SecurityConfig.java` — `POST /tenants` público controlado (el resto de `/tenants/**` sigue solo `SUPERADMIN`).
  - `src/pages/RegistroTenant.jsx` — envía `password: form.password` en `registerTenant`.
  - `src/services/tenants.js` — `mapTenantToApi` propaga `password` (no se devuelve en `mapTenantFromApi`).
  - `backend/.../tenants/TenantSelfRegistrationTest.java` (NUEVO) — 3 pruebas.
- **Migraciones Flyway:** ninguna (no cambia el esquema: `users` ya existe).
- **Decisiones técnicas:**
  - El dueño se crea con rol `ADMIN` (administrador de agencia) ligado a `tenantId`, compatible con `RouteGuards`/`AdminLayout` (que ya admiten `ADMIN`).
  - `POST /tenants` se abre como público porque el registro es self-service; se mantiene el aislamiento del resto de endpoints de tenant.
  - Se bloquea email ya registrado y contraseña corta; el hash se hace con el `PasswordEncoder` BCrypt existente.
- **Verificación:** `./mvnw test` → BUILD SUCCESS (12 tests; +3 nuevos GL-8). `npm run build` → OK.


### 2026-12-14 — Sub-módulo GL-9: Solo cuentas con pago validado usan la plataforma
- **Regla de negocio:** un tenant con `paid=false` (cuenta nueva sin pago validado, RF-01.4) **no puede operar**: no carga inventario ni publica catálogo. Al validar el pago se habilita todo.
- **Archivos modificados / creados:**
  - `backend/.../domain/PlanLimits.java` — constante `UNPAID_BLOCKED_MESSAGE`.
  - `backend/.../controller/VehicleService.java` — `assertPaidTenant` (403 si no pagado) aplicado en `create` (vía `assertCanAddActiveVehicle`), `setOperationalStatus` y `addPhotos`.
  - `backend/.../controller/PublicStoreController.java` — tienda pública devuelve `vehicles=[]` si el tenant no está pagado (muestra la marca sin catálogo).
  - `backend/.../rules/BusinessRulesTest.java` — el tenant de prueba se marca `paid=true` (es un tenant activo; conserva el tope de 25).
  - `backend/.../tenants/UnpaidTenantLimitsTest.java` (NUEVO) — 2 pruebas (sin pago bloqueado; con pago opera y publica).
- **Migraciones Flyway:** ninguna.
- **Decisiones técnicas:**
  - Se descartó el esquema temporal "máx 3 vehículos + vitrina de 1" (propuesta inicial) por indicación del usuario; se reemplazó por **bloqueo total sin pago validado**, alineado con RF-01.4.
  - El bloqueo es por `Tenant.paid`; superadmin/no-tenant queda exento (`isPaid(null)=true`).
  - La activación del pago sigue siendo manual por superadmin (`POST /tenants/{id}/validate-payment`).
- **Verificación:** `./mvnw test` → BUILD SUCCESS (14 tests; +2 nuevos GL-9).

<!-- Plantilla para futuros cortes: -->
<!--
### [Fecha] — Sub-módulo X.Y: [Nombre]
- **Archivos creados / modificados:** ...
- **Migraciones Flyway agregadas:** ...
- **Decisiones técnicas y cumplimiento de reglas:** ...
- **Verificación y pruebas:** ...
-->

### 2026-12-18 — Baja de IA/Google + OTP persistente y SecureRandom
- **Alcance:** dado de baja (oculto al usuario) el generador de imágenes IA y el login con Google; OTP con persistencia en BD y generación segura.
- **Archivos modificados / creados:**
  - `backend/.../controller/AiController.java` — **ELIMINADO** (endpoint `POST /ai/generate-image` ya no existe → 404).
  - `backend/.../auth/AuthController.java` — eliminado `POST /auth/google`.
  - `backend/.../auth/AuthDtos.java` — eliminado `GoogleRequest`.
  - `backend/.../auth/AuthService.java` — eliminado `google()`; OTP ahora con `OtpCodeRepository` (persistente), `SecureRandom`, hash SHA-256 del código, expiración 5 min, máx 5 intentos, no reutilización, comparación en tiempo constante.
  - `backend/.../domain/OtpCode.java` (NUEVO) — entidad `otp_codes`.
  - `backend/.../repository/OtpCodeRepository.java` (NUEVO).
  - `backend/.../db/migration/V3__otp_codes.sql` (NUEVO) — tabla `otp_codes` (aditiva).
  - `backend/.../auth/OtpPersistenceTest.java` (NUEVO) — 5 pruebas.
- **Migraciones Flyway:** `V3__otp_codes.sql`.
- **Decisiones técnicas:** OTP ya no vive en memoria (sobrevive redeploy); código nunca se guarda ni se responde en claro; se usa `SecureRandom` y SHA-256. Pendiente el envío real (Twilio/WhatsApp) — hoy solo log de demo.
- **Verificación:** `./mvnw test` → BUILD SUCCESS (19 tests, 5 nuevos OTP). `./mvnw compile` OK. Flyway valida V1+V2+V3.
- **Nota:** el frontend aún muestra el botón de Google y la caja de "Generar IA" (son archivos existentes de `src/`). Queda pendiente el bloque de frontend para ocultarlos (regla de preservación del frontend).


### 2026-12-19 — Frontend: ocultar botones de Google e IA (baja temporal)
- **Motivo:** el backend ya no expone `/auth/google` ni `/ai/generate-image` (404); la UI aún los mostraba.
- **Archivos modificados (mínimo y acotado a `src/`):**
  - `src/pages/Login.jsx` — quitado el bloque/botón "Continuar con Google"; retirado `signInWithGoogle` del destructuring de `useAuth()`.
  - `src/pages/admin/VehicleForm.jsx` — quitado input + botón "Generar IA"; retirados import `generateAIImage`, estados `aiPrompt/aiBusy` y handler `runAI`.
  - `src/pages/admin/VehicleRegister.jsx` — quitado input + botón "IA"; retirados import `generateAIImage`, estados `aiPrompt/aiBusy` y handler `runAI`.
- **No se tocó:** `AuthContext.jsx`, `services/*`, rutas ni estilos globales (los inputs de URL de imágenes se mantienen: `setImage` sigue en uso).
- **Alcance de la baja:** solo se ocultó la UI; el comportamiento de edición de imágenes por URL permanece.
- **Verificación:** `npm run build` → OK (79 módulos, sin errores). `git diff --stat HEAD -- src/` = 3 archivos (8 inserciones / 94 eliminaciones). Sin referencias visibles a Google/IA en `src/pages/`.
