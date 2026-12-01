TODO.md — Plan de Desarrollo y Hoja de Ruta (v3.0)
Proyecto: Plataforma de Gestión Vehicular, Leads y Cotizaciones — Autos y Motos de San Luis

🎯 Objetivo Principal
Garantizar la implementación completa y el correcto funcionamiento de las Funcionalidades Fundamentales (Core System) para que el software sea 100% operativo en producción.
Los módulos de cálculo financiero automático, generación de cotizaciones a crédito, empaquetado de tarjetas digitales, automatización en redes sociales y add-ons avanzados quedan documentados exclusivamente para la Fase 2 (Siguiente Etapa — Add-ons).

🚀 FASE 1: Funcionalidades Fundamentales (Prioridad Alta — Core System)
1. Módulo de Gestión de Inventario Vehicular (CRUD & Ciclo de Vida)
* [ ] Formulario de Alta y Registro de Vehículos
    * [ ] Implementar captura estructurada de campos obligatorios: Marca, Modelo, Año, Descripción de adquisición y Detalles generales.
    * [ ] Implementar carga directa de archivos de imagen desde el cliente (reemplazar entrada manual de URLs por subida con compresión).
    * [ ] Configurar almacenamiento seguro de archivos multimedia (Cloud Storage / Servidor).
* [ ] Máquina de Estados y Ciclo de Vida del Inventario
    * [ ] Implementar control de estados mutuos y excluyentes: En el Garage, En el negocio, Asignado, En el taller y Vendido.
    * [ ] Permitir actualización rápida de estatus desde la vista general del inventario.
* [ ] Validación Estricta de Reglas y Límites del Plan Base
    * [ ] Implementar validación en backend para limitar a un máximo de 25 vehículos activos por cuenta.
    * [ ] Validar el límite de máximo 3 fotografías por vehículo en el Plan Base.

2. Módulo de Registro de Interesados (Leads) y Perfil de Cliente
* [ ] Registro de Prospectos y Captura de Visitas
    * [ ] Formulario de captura rápida para vendedores en piso (Nombre, Teléfono/WhatsApp, Correo).
    * [ ] Registro obligatorio de la fuente u origen del lead: Redes Sociales, Directo en tienda u Otra Fuente (Plática casual/Recomendación).
    * [ ] Registro automático de la fecha y hora exacta de la visita a la tienda.
* [ ] Vinculación con Inventario y Notas de Atención
    * [ ] Selector para vincular uno o varios vehículos del inventario activo que le interesaron al prospecto.
    * [ ] Campo de texto para notas específicas de la visita (presupuesto, enganche offered, prueba de manejo).
* [ ] Expediente Único del Cliente y Control de Duplicados
    * [ ] Agrupación de visitas por número telefónico para evitar perfiles duplicados.
    * [ ] Vista de línea de tiempo (Timeline) cronológica con el historial de visitas, vehículos consultados y vendedor que atendió.
    * [ ] Buscador centralizado y lista de leads con filtros por origen y fecha.

3. Arquitectura Backend, Seguridad e Infraestructura (Despliegue en Neubox)
* [ ] Autenticación y Control de Acceso por Roles
    * [ ] Sistema de autenticación de usuarios (Administrador / Vendedor).
    * [ ] Protección de endpoints API según el rol del usuario.
* [ ] Base de Datos y Migraciones
    * [ ] Crear scripts de migración Flyway (db/migration/) para inicialización y evolución del esquema de BD.
    * [ ] Configurar perfil de producción (ddl-auto=validate).
* [ ] Aprovisionamiento, Contenedores y Pruebas (Servidor Neubox)
    * [ ] Crear Dockerfile y docker-compose.yml para empaquetado y despliegue en contenedores en Neubox.
    * [ ] Configurar aprovisionamiento de subdominios, registros DNS y certificados SSL en la infraestructura de Neubox.
    * [ ] Implementar pruebas unitarias e integración para endpoints y servicios core.

🔮 FASE 2: Add-ons y Extensiones Futuras (Siguiente Etapa — Post-Lanzamiento)
Las siguientes funcionalidades quedan diferidas como Add-ons para la siguiente etapa de desarrollo una vez que el sistema fundamental esté 100% operativo en producción.
* [ ] Add-on 1: Calculadora Financiera de Crédito y Cotizador
    * [ ] Implementar cálculo automático con valores fijos:
        * Comisión de apertura: 4%
        * Tasa de interés mensual: 1.25%
        * Cuota fija de administración: $80 MXN
        * Trámite de cambio de propietario: $3,000 MXN
    * [ ] Resumen y exportación de cotización (texto estructurado para compartir por WhatsApp).
    * [ ] Formateo de desglose financiero (Monto a crédito, Capital, Interés, Mensualidad final).
* [ ] Add-on 2: Diseñador de Tarjetas Digitales (PDF / Imagen)
    * Generación de tarjetas visuales estilizadas exportables como imagen o PDF de alta resolución con desglose financiero.
* [ ] Add-on 3: Editor IA & Marcos Corporativos (Watermarking)
    * Procesamiento automático de fotografías para incrustar marcos corporativos con Logo, Precio, Marca, Modelo y Teléfono.
* [ ] Add-on 4: Bot IA 24/7 & Reserva de Citas
    * Asistente conversacional inteligente para atención automatizada de dudas y agendamiento de citas en piso.
* [ ] Add-on 5: Publicador Multicanal Automático (FB, Instagram, TikTok)
    * Módulo de programación diaria y ráfaga de publicaciones masivas ("Publicar Todo Disponible") en redes y Estados de WhatsApp.
    * Publicación automatizada de videos en TikTok.
* [ ] Add-on 6: Despublicación Automática de Vendidos
    * Retiro automático en menos de 5 minutos de las publicaciones en redes sociales cuando una unidad pasa a estatus VENDIDO.
* [ ] Add-on 7: Dashboard Avanzado de Alcance y Analítica
    * Panel de seguimiento de visualizaciones, impresiones e interacciones por publicación y red social.
* [ ] Add-on 8: Motor de Historias Verticales (9:16)
    * Generador de plantillas en formato vertical para Instagram Stories, Facebook Stories y TikTok.
* [ ] Add-on 9: Pasarela de Pagos SPEI / Tarjeta
    * Cobro recurrente de suscripciones SaaS y cobro de add-ons mediante Stripe / Openpay / SPEI.
