---
name: checklist-hook
description: Reglas obligatorias para ejecutar TODO.md de forma incremental y auditada
alwaysApply: true
---

# Reglas de Ejecución sobre TODO.md y BITACORA.md

1. **Fuente de verdad:** Antes de escribir código, lee siempre `TODO.md` y `BITACORA.md`.
2. **Alcance estricto de Fase 1:** Ejecuta únicamente los ítems pendientes (`- [ ]`) de la **FASE 1 (Core System)**. Está estrictamente prohibido implementar funcionalidades de la **FASE 2 (Add-ons)** salvo instrucción explícita del usuario.
3. **Preservación estricta del Frontend existente:**
   - **NO modificar, refactorizar ni eliminar** archivos, componentes, rutas, estilos o código del frontend que ya existe en el repositorio.
   - Si una funcionalidad nueva de `TODO.md` (por ejemplo: vista timeline de leads, selector de vehículos en visita o carga de imágenes) requiere interfaz y no existe aún, **crea componentes o vistas nuevas independientes** sin alterar las actuales.
   - Si el frontend existente necesita consumir endpoints del backend nuevo, respeta los contratos/rutas que ya espera o crea adaptadores nuevos sin romper el flujo visual actual.
4. **Avance por bloques pequeños:** Aborda máximo **un sub-módulo a la vez** (por ejemplo: 1.1 Formulario de Alta, luego 1.2 Máquina de Estados, etc.). No intentes completar toda la Fase 1 en un solo turno.
5. **Reglas de negocio obligatorias en Backend:**
   - Límites del Plan Base: máximo **25 vehículos activos** por cuenta y máximo **3 fotografías** por vehículo validados en backend.
   - Estados mutuamente excluyentes: `En el Garage`, `En el negocio`, `Asignado`, `En el taller`, `Vendido`.
   - Deduplicación de leads por número telefónico con historial cronológico de visitas.
   - Esquema de BD gestionado exclusivamente mediante migraciones Flyway (`db/migration/V*__*.sql`) y `spring.jpa.hibernate.ddl-auto=validate` en producción.
6. **Seguridad y secretos:**
   - Nunca hardcodear contraseñas, tokens JWT, llaves de almacenamiento ni credenciales de BD en el código o en `docker-compose.yml`.
   - Mantener `.env` fuera de git y documentar variables requeridas en `.env.example`.
7. **Verificación obligatoria antes de marcar `[x]`:**
   - Backend: verificar compilación y pruebas (`./mvnw test` o `./gradlew test` / `mvn clean compile`).
   - Frontend (si se agregaron vistas/componentes nuevos): verificar build (`npm run build`) y confirmar con `git status` / `git diff` que ningún archivo previo del frontend fue alterado.
   - Solo marca `[x]` en `TODO.md` cuando el código compile y las pruebas del bloque pasen sin errores.
8. **Registro en `BITACORA.md` y pausa obligatoria:**
   - Al terminar cada sub-módulo, documenta en `BITACORA.md`: archivos creados/modificados, migraciones Flyway agregadas, decisiones técnicas y resultado de pruebas.
   - Detente al finalizar el sub-módulo, muestra un resumen claro de lo hecho y espera aprobación antes de continuar al siguiente bloque.