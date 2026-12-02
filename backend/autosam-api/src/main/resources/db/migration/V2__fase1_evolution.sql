-- ============================================================
-- V2__fase1_evolution.sql
-- Evolución de esquema para la Fase 1 (Core System).
--
-- Agrega las estructuras nuevas que requieren los módulos 2 y 3
-- (fotos de vehículo, visitas de lead, estatus operativos) y el
-- soporte de datos para el rol VENDEDOR. Las migraciones son
-- ADITIVAS: no eliminan ni renombran columnas existentes, por lo
-- que no rompen el frontend ni los contratos actuales.
--
-- Nota sobre el rol VENDEDOR: users.role es VARCHAR(255), por lo
-- que no requiere cambio estructural. El nuevo valor se valida en
-- la capa de dominio (enum Role) y aquí solo se documenta.
-- ============================================================

-- ------------------------------------------------------------
-- vehicle_photos  (Módulo 2.3 — carga directa de imágenes)
-- Fotos subidas por multipart/form-data y guardadas en disco.
-- El DTO de respuesta sigue exponiendo `images: string[]`
-- derivado de esta tabla, preservando el contrato con el front.
-- ------------------------------------------------------------
CREATE TABLE vehicle_photos (
    id            UUID          NOT NULL,
    vehicle_id    UUID          NOT NULL,
    url           VARCHAR(1000) NOT NULL,
    file_name     VARCHAR(255),
    content_type  VARCHAR(100),
    size_bytes    BIGINT,
    is_primary    BOOLEAN       NOT NULL DEFAULT FALSE,
    sort_order    INTEGER       NOT NULL DEFAULT 0,
    created_at    TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_vehicle_photos PRIMARY KEY (id),
    CONSTRAINT fk_vehicle_photos_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
);

CREATE INDEX idx_vehicle_photos_vehicle ON vehicle_photos (vehicle_id);

-- ------------------------------------------------------------
-- lead_visits  (Módulo 3.1 — registro de visitas en piso)
-- Cada visita queda asociada a un lead (expediente único) con
-- fecha/hora automática, vendedor que atendió, origen, y notas.
-- ------------------------------------------------------------
CREATE TABLE lead_visits (
    id            UUID          NOT NULL,
    lead_id       UUID          NOT NULL,
    seller_id     UUID,
    seller_name   VARCHAR(255),
    origin        VARCHAR(255)  NOT NULL,
    origin_channel VARCHAR(255),
    notes         VARCHAR(2000),
    visited_at    TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_lead_visits PRIMARY KEY (id),
    CONSTRAINT fk_lead_visits_lead FOREIGN KEY (lead_id) REFERENCES leads (id)
);

CREATE INDEX idx_lead_visits_lead ON lead_visits (lead_id);
CREATE INDEX idx_lead_visits_visited_at ON lead_visits (visited_at);

-- ------------------------------------------------------------
-- Columnas de apoyo en leads para el expediente único (Módulo 3.2).
-- Aditivas y nullable: no rompen filas ni contratos existentes.
-- ------------------------------------------------------------
ALTER TABLE leads ADD COLUMN normalized_phone VARCHAR(10);
ALTER TABLE leads ADD COLUMN assigned_seller_id UUID;

CREATE INDEX idx_leads_normalized_phone ON leads (normalized_phone);
