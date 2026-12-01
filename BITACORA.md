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

## Índice de Avance por Módulo (Fase 1)
- [ ] **1.1** Formulario de Alta y Registro de Vehículos
- [ ] **1.2** Máquina de Estados y Ciclo de Vida del Inventario
- [ ] **1.3** Validación Estricta de Reglas y Límites del Plan Base
- [ ] **2.1** Registro de Prospectos y Captura de Visitas
- [ ] **2.2** Vinculación con Inventario y Notas de Atención
- [ ] **2.3** Expediente Único del Cliente y Control de Duplicados
- [ ] **3.1** Autenticación y Control de Acceso por Roles
- [ ] **3.2** Base de Datos y Migraciones (Flyway + `ddl-auto=validate`)
- [ ] **3.3** Aprovisionamiento, Contenedores y Pruebas (Servidor Neubox)

---

## Registro Cronológico de Cortes

<!-- Plantilla que completará el agente al finalizar cada sub-módulo:
### [Fecha] — Sub-módulo X.Y: [Nombre]
- **Archivos creados / modificados:**
  - `ruta/archivo`
- **Migraciones Flyway agregadas:**
  - `db/migration/V#__descripcion.sql` (o N/A)
- **Decisiones técnicas y cumplimiento de reglas:**
  - Detalle breve
- **Verificación y pruebas:**
  - Backend: `[resultado compile/test]`
  - Frontend: `[resultado build y verificación git diff sin cambios en frontend previo]`
-->