# TODO.md — Plan de Desarrollo y Hoja de Ruta (v3.1)
**Proyecto:** Plataforma de Gestión Vehicular, Leads y Cotizaciones — Autos y Motos de San Luis

## 🎯 Objetivo Principal
Garantizar la implementación completa y el correcto funcionamiento de las Funcionalidades Fundamentales (**Core System**) en backend (`Spring Boot + PostgreSQL + Flyway`) y vistas nuevas necesarias para que el software sea 100% operativo en producción en Neubox.

### Reglas Arquitectónicas Obligatorias
- **Preservación del Frontend Existente:** No modificar, refactorizar ni eliminar archivos, rutas ni estilos actuales de `src/`. Cualquier interfaz nueva requerida por Fase 1 debe crearse en componentes o vistas nuevas independientes.
- **Compatibilidad de Contratos:** Mantener vigentes las respuestas JSON actuales de `/vehicles`, `/leads`, `/public/*`, `/auth/*` y `/tenants/*`.
- **Alcance Cerrado:** Los módulos de cálculo financiero, cotizaciones a crédito, tarjetas digitales, automatización en redes sociales y add-ons quedan documentados exclusivamente para la **Fase 2 (Post-Lanzamiento)**.

---

## 🚀 FASE 1: Funcionalidades Fundamentales (Prioridad Alta — Core System)

### 1. Cimientos Backend: Base de Datos, Migraciones y Seguridad (Prioridad Crítica)
- [x] **1.1 Inicialización de Esquema con Flyway (`db/migration/`)**
  - [x] Crear `V1__init_schema.sql` reflejando exactamente el esquema actual de entidades (`tenants`, `users`, `vehicles`, `vehicle_images`, `leads`, `lead_vehicles`, `notifications`) para compatibilidad con `ddl-auto=validate`.
  - [x] Crear migraciones evolutivas (`V2__...sql`) para nuevas tablas/columnas requeridas por Fase 1 (`vehicle_photos`, `lead_visits`, rol `VENDEDOR`, `operational_status` normalizado).
  - [x] Validar arranque limpio con perfil `prod` (`spring.jpa.hibernate.ddl-auto=validate` y `flyway.enabled=true`).
- [x] **1.2 Autenticación y Control de Acceso por Roles (`ADMIN` / `VENDEDOR`)**
  - [x] Extender `Role` para soportar `VENDEDOR` (además de `ADMIN` / `TENANT` y `SUPERADMIN` sin romper sesiones JWT existentes).
  - [x] Configurar reglas de autorización por rol en `SecurityConfig` y controladores (ej. solo `ADMIN` elimina vehículos/leads o gestiona usuarios; `VENDEDOR` crea/actualiza inventario y registra visitas).

---

### 2. Módulo de Gestión de Inventario Vehicular (Reglas, Estados y Carga Multimedia)
- [x] **2.1 Validación Estricta de Límites del Plan Base (Backend)**
  - [x] Validar en `VehicleService` un máximo de **25 vehículos activos** por cuenta (`tenantId`) para cuentas en Plan Base antes de crear o reactivar unidades.
  - [x] Validar en backend un máximo de **3 fotografías** por vehículo en Plan Base.
- [x] **2.2 Máquina de Estados y Ciclo de Vida del Inventario**
  - [x] Normalizar en backend los 5 estados operativos mutuamente excluyentes (`En el Garage`, `En el negocio`, `Asignado`, `En el taller`, `Vendido`) con validación de transiciones y sincronización coherente con `status` comercial (`Disponible`, `Reservado`, `Vendido`).
  - [x] Crear componente/vista nueva de actualización rápida de los 5 estatus operativos en inventario sin alterar `Inventory.jsx` existente.
- [x] **2.3 Carga Directa y Almacenamiento Seguro de Imágenes**
  - [x] Agregar dependencia de procesamiento de imágenes en `pom.xml` (ej. `Thumbnailator`) para redimensionar y comprimir archivos al subirlos.
  - [x] Crear entidad `VehiclePhoto` y endpoint `POST /vehicles/{id}/photos` (`multipart/form-data`) con almacenamiento persistente en disco/volumen (y manteniendo `images: string[]` sincronizado en el DTO de respuesta).
  - [x] Crear componente nuevo de subida de archivos con vista previa (para vistas nuevas) sin modificar `VehicleForm.jsx` ni `VehicleRegister.jsx` existentes.

---

### 3. Módulo de Registro de Interesados (Leads), Visitas y Expediente Único
- [x] **3.1 Registro de Visitas y Vinculación con Inventario**
  - [x] Extender el modelo de leads con entidad `LeadVisit` para registrar cada visita en piso con fecha/hora automática, vendedor que atendió (`userId`), origen obligatorio (`Redes Sociales`, `Directo en tienda`, `Otra Fuente`), vehículos consultados y notas de atención (presupuesto, enganche, prueba de manejo).
  - [x] Mantener compatibilidad total con los endpoints actuales `POST /leads` y `POST /public/leads`.
- [x] **3.2 Expediente Único del Cliente y Control de Duplicados**
  - [x] Implementar agrupación/deduplicación automática de prospectos por número telefónico (10 dígitos) al registrar visitas en piso o desde web, acumulando visitas bajo un mismo expediente de cliente.
  - [x] Crear endpoint de consulta de expediente por teléfono/lead con historial cronológico de visitas, vehículos consultados y vendedor asignado.
  - [x] Crear vista/modal nuevo de **Línea de Tiempo (Timeline)** cronológica del cliente (conectado desde una ruta o botón nuevo sin modificar `Leads.jsx` existente).

---

### 4. Contenedores, Pruebas y Despliegue en Neubox
- [x] **4.1 Pruebas Unitarias y de Integración (`src/test/`)**
  - [x] Implementar pruebas unitarias de reglas de negocio (tope de 25 vehículos, tope de 3 fotos, máquina de 5 estados, deduplicación por teléfono).
  - [x] Implementar pruebas de integración con MockMvc / Spring Security para validar permisos por rol (`ADMIN` vs `VENDEDOR`) y contratos JSON.
- [x] **4.2 Empaquetado Docker y Configuración de Entorno**
  - [x] Crear `.env.example` raíz y backend con todas las variables requeridas (`DATABASE_URL`, `JWT_SECRET`, `STORAGE_PATH`, `CORS_ORIGINS`, etc.).
  - [x] Crear `Dockerfile` multi-stage para `autosam-api` y `docker-compose.yml` (API + PostgreSQL + volumen persistente para fotos y BD) sin secretos hardcodeados.
- [x] **4.3 Puesta en Producción en Servidor Neubox**
  - [x] Documentar e implementar configuración de despliegue en Neubox (subdominios, registros DNS, reverse proxy y certificados SSL).

---

## 🔮 FASE 2: Add-ons y Extensiones Futuras (Siguiente Etapa — Post-Lanzamiento)
Las siguientes funcionalidades quedan diferidas como Add-ons para la siguiente etapa de desarrollo una vez que el sistema fundamental esté 100% operativo en producción.
- [ ] **Add-on 1: Calculadora Financiera de Crédito y Cotizador**
  - [ ] Implementar cálculo automático con valores fijos:
    - Comisión de apertura: `4%`
    - Tasa de interés mensual: `1.25%`
    - Cuota fija de administración: `$80 MXN`
    - Trámite de cambio de propietario: `$3,000 MXN`
  - [ ] Resumen y exportación de cotización (texto estructurado para compartir por WhatsApp).
  - [ ] Formateo de desglose financiero (Monto a crédito, Capital, Interés, Mensualidad final).
- [ ] **Add-on 2: Diseñador de Tarjetas Digitales (PDF / Imagen)**
  - Generación de tarjetas visuales estilizadas exportables como imagen o PDF de alta resolución con desglose financiero.
- [ ] **Add-on 3: Editor IA & Marcos Corporativos (Watermarking)**
  - Procesamiento automático de fotografías para incrustar marcos corporativos con Logo, Precio, Marca, Modelo y Teléfono.
- [ ] **Add-on 4: Bot IA 24/7 & Reserva de Citas**
  - Asistente conversacional inteligente para atención automatizada de dudas y agendamiento de citas en piso.
- [ ] **Add-on 5: Publicador Multicanal Automático (FB, Instagram, TikTok)**
  - Módulo de programación diaria y ráfaga de publicaciones masivas ("Publicar Todo Disponible") en redes y Estados de WhatsApp.
  - Publicación automatizada de videos en TikTok.
- [ ] **Add-on 6: Despublicación Automática de Vendidos**
  - Retiro automático en menos de 5 minutos de las publicaciones en redes sociales cuando una unidad pasa a estatus `VENDIDO`.
- [ ] **Add-on 7: Dashboard Avanzado de Alcance y Analítica**
  - Panel de seguimiento de visualizaciones, impresiones e interacciones por publicación y red social.
- [ ] **Add-on 8: Motor de Historias Verticales (9:16)**
  - Generador de plantillas en formato vertical para Instagram Stories, Facebook Stories y TikTok.
- [ ] **Add-on 9: Pasarela de Pagos SPEI / Tarjeta**
  - Cobro recurrente de suscripciones SaaS y cobro de add-ons mediante Stripe / Openpay / SPEI.