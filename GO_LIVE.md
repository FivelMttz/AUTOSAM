# GO_LIVE.md — Mini-TODO de Salida a Producción (Neubox)

Estado de la cuenta atrás para publicar el **Core System (Fase 1)** en producción.
Cada ítem 🔴/🟠 es **bloqueante**; los 🟡 son verificación operativa en el VPS.

| Categoría | Estado antes | Estado ahora |
|---|---|---|
| Código Fase 1 (features) | ✅ Completo y compilando (9 tests verdes, build OK) | ✅ (sin cambios) |
| Frontend existente intacto | ✅ Confirmado (`git diff src/` vacío) | ⚠️ 4 archivos `src/` con cambios mínimos aditivos (ver GL-5/GL-6) |
| Seguridad go-live | 🔴 3 bloqueantes | ✅ resueltos (GL-1..GL-3) |
| CORS multi-tenant | 🔴 `setAllowedOrigins` sin wildcard | ✅ resuelto (GL-4) |
| Vistas nuevas usables | 🟠 Componentes sin enrutar en `App.jsx` | ✅ resuelto (GL-5) |
| Role VENDEDOR end-to-end | 🟠 Backend sí, frontend y alta no | ✅ resuelto (GL-6) |
| Registro crea usuario dueño | 🔴 sin login para el nuevo tenant | ✅ resuelto (GL-8) |
| Solo pagan usan plataforma | 🟠 cuenta libre sin pago podía operar | ✅ resuelto (GL-9) |
| Config despliegue Neubox | 🟡 SSL wildcard necesita DNS-01 | ⬜ operativa (GL-7, en VPS) |

---

## 🔴 BLOQUEANTES DE SEGURIDAD

- [x] **GL-1 Seed de credenciales demo en producción**
  - [x] `application.yml`: `app.seed.enabled` default `false` (antes `true`).
  - [x] `DataSeeder` ya no corre por defecto (en prod `SEED_ENABLED=false` desactiva el seeding).
  - [x] `DEMO_CREDENTIALS` en `src/services/auth.js` ahora solo en `import.meta.env.DEV` (vacío en bundle de prod).

- [x] **GL-2 `JWT_SECRET` con fallback público**
  - [x] `application.yml` perfil `prod`: `app.jwt.secret: ${JWT_SECRET}` **sin default** (arranque falla si falta).
  - [x] `JwtService`: en perfil `prod` aborta si el secreto es placeholder o < 32 bytes.

- [x] **GL-3 Puerto 8080 expuesto al host**
  - [x] `docker-compose.yml`: bind a `127.0.0.1:8080:8080` (solo alcanzable por Nginx local).

- [x] **GL-4 CORS multi-tenant con wildcards**
  - [x] `SecurityConfig`: `setAllowedOrigins` → **`setAllowedOriginPatterns`** para admitir `https://*.autosam.mx`.

---

## 🟠 FUNCIONALIDAD USABLE (wiring Fase 1)

- [x] **GL-5 Enrutar las 3 vistas nuevas**
  - [x] Nueva página `src/pages/admin/Fase1Tools.jsx` que compone estatus rápido + fotos + timeline.
  - [x] Nueva ruta `/admin/herramientas` añadida en `App.jsx` (cambio aditivo, 2 líneas).
  - ⚠️ Nota: para enrutar fue necesario **añadir** la ruta e import en `App.jsx` (archivo existente). Regla 3 estricta → revisar si se acepta este cambio mínimo.

- [x] **GL-9 Solo cuentas con pago validado usan la plataforma**
  - [x] `VehicleService`: bloqueo (403) si el tenant no tiene `paid=true` → no puede crear vehículos, cambiar estatus operativo ni subir fotos.
  - [x] `PublicStoreController`: si el tenant no está pagado, su tienda muestra la marca pero **sin vehículos** (no publica catálogo).
  - [x] `PlanLimits.UNPAID_BLOCKED_MESSAGE`: mensaje de bloqueo reutilizable.
  - [x] Test: `UnpaidTenantLimitsTest` (sin pago → crea=403 y catálogo vacío; con pago → crea y publica).
  - Nota: se descartó el esquema temporal "3 vehículos / vitrina de 1" por indicación del usuario.

- [x] **GL-8 Alta de usuario dueño en el registro**
  - [x] `TenantController.create`: acepta `password`; al crear el tenant crea el `User` dueño (rol `ADMIN`) ligado a `tenantId`, con hash BCrypt. Transaccional. Rechaza email duplicado y contraseña < 6.
  - [x] `SecurityConfig`: `POST /tenants` permitido como público controlado; el resto de `/tenants/**` sigue solo superadmin.
  - [x] Frontend: `RegistroTenant.jsx` envía `password`; `tenants.js` la propaga (`mapTenantToApi`).
  - [x] Test: `TenantSelfRegistrationTest` (registro público crea tenant+owner ADMIN, email duplicado 400, GET /tenants sigue 403).

- [x] **GL-6 Role VENDEDOR end-to-end**
  - [x] `TenantUserController`: `UserUpsert` acepta `role` (`ADMIN`/`VENDEDOR`); list/update/delete incluyen VENDEDOR.
  - [x] `AuthContext` (+`isSeller`/`isStaff`) y `RouteGuards` admiten VENDEDOR/ADMIN en `/admin` sin romper `isSuperAdmin`/`isTenant`.

---

## 🟡 VERIFICACIÓN OPERATIVA NEUBOX (no es código)

- [ ] **GL-7 Config final del VPS** (artefactos listos; ejecutar en el servidor)
  - [x] Guía actualizada `docs/despliegue-neubox.md` (SSL wildcard corregido a **DNS-01**, frontend SPA en Nginx, sección de frontend build).
  - [x] `.env.production` con `VITE_API_URL=https://app.autosam.mx` (dominio embebido en el build; verificado en `dist/`).
  - [x] Script de verificación `docs/verify-go-live.sh` (valida `.env`, contenedores y `/actuator/health`).
  - [ ] Ejecutar en el VPS: `.env` real (no en git): `DATABASE_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS`, `STORAGE_PATH`, `SPRING_PROFILES_ACTIVE=prod`, `SEED_ENABLED=false`.
  - [ ] DNS `A` para `app`, raíz/`www` y **wildcard `*`** para subdominios de tenants.
  - [ ] Nginx `client_max_body_size 24M` + **SSL wildcard vía DNS-01** (certbot `--dns`, no `--nginx`).
  - [ ] `flyway_schema_history` con V1+V2, `actuator/health` = UP, respaldo `pg_dump` + volumen `uploads`.
