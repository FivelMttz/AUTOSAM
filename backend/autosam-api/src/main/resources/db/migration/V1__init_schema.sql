-- ============================================================
-- V1__init_schema.sql
-- Esquema base del Core System (Autos y Motos de San Luis).
-- Refleja exactamente el mapeo de las entidades JPA existentes
-- (Tenant, User, Vehicle, Lead, LeadVehicle, Notification) para
-- ser compatible con spring.jpa.hibernate.ddl-auto=validate.
--
-- Compatible con PostgreSQL y con H2 en MODE=PostgreSQL.
-- Todos los UUID son generados en la aplicación (Hibernate
-- @GeneratedValue), por lo que las columnas son NOT NULL sin
-- valor por defecto en BD.
-- ============================================================

-- ------------------------------------------------------------
-- tenants
-- ------------------------------------------------------------
CREATE TABLE tenants (
    id                    UUID          NOT NULL,
    tenant_code           VARCHAR(255)  NOT NULL,
    agency_name           VARCHAR(255)  NOT NULL,
    legal_name            VARCHAR(255),
    rfc                   VARCHAR(255),
    owner                 VARCHAR(255),
    email                 VARCHAR(255)  NOT NULL,
    phone                 VARCHAR(255),
    subdomain             VARCHAR(255)  NOT NULL,
    custom_domain         VARCHAR(255),
    plan                  VARCHAR(255)  NOT NULL,
    status                VARCHAR(255)  NOT NULL,
    paid                  BOOLEAN       NOT NULL,
    schema_name           VARCHAR(255),
    base_domain           VARCHAR(255),
    logo_url              VARCHAR(255),
    tagline               VARCHAR(255),
    address               VARCHAR(255),
    whatsapp              VARCHAR(255),
    brand_color           VARCHAR(255),
    cname_ok              BOOLEAN       NOT NULL,
    billing_cycle         VARCHAR(255),
    region                VARCHAR(255),
    last_payment_amount   DOUBLE PRECISION,
    last_payment_spei     VARCHAR(255),
    last_payment_date     TIMESTAMP(6) WITH TIME ZONE,
    created_at            TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_tenants PRIMARY KEY (id),
    CONSTRAINT uk_tenants_tenant_code UNIQUE (tenant_code),
    CONSTRAINT uk_tenants_subdomain UNIQUE (subdomain)
);

-- ------------------------------------------------------------
-- tenant_addons (ElementCollection List<String> addons)
-- ------------------------------------------------------------
CREATE TABLE tenant_addons (
    tenant_id UUID          NOT NULL,
    addon_id  VARCHAR(255),
    CONSTRAINT fk_tenant_addons_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id)
);

-- ------------------------------------------------------------
-- users
-- ------------------------------------------------------------
CREATE TABLE users (
    id                 UUID         NOT NULL,
    email              VARCHAR(255) NOT NULL,
    password_hash      VARCHAR(255) NOT NULL,
    name               VARCHAR(255) NOT NULL,
    role               VARCHAR(255) NOT NULL,
    tenant_id          UUID,
    phone              VARCHAR(255),
    identity_verified  BOOLEAN      NOT NULL,
    created_at         TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);

-- ------------------------------------------------------------
-- vehicles
-- ------------------------------------------------------------
CREATE TABLE vehicles (
    id                  UUID         NOT NULL,
    tenant_id           UUID,
    brand               VARCHAR(255) NOT NULL,
    model               VARCHAR(255) NOT NULL,
    model_year          INTEGER,
    price               DOUBLE PRECISION,
    currency            VARCHAR(255),
    type                VARCHAR(255),
    fuel_type           VARCHAR(255),
    transmission        VARCHAR(255),
    km                  INTEGER,
    color               VARCHAR(255),
    vin                 VARCHAR(255),
    description         VARCHAR(2000),
    status              VARCHAR(255),
    operational_status  VARCHAR(255),
    featured            BOOLEAN      NOT NULL,
    created_at          TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_vehicles PRIMARY KEY (id)
);

-- ------------------------------------------------------------
-- vehicle_images (ElementCollection List<String> images)
-- ------------------------------------------------------------
CREATE TABLE vehicle_images (
    vehicle_id UUID          NOT NULL,
    url        VARCHAR(1000),
    CONSTRAINT fk_vehicle_images_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
);

-- ------------------------------------------------------------
-- leads
-- ------------------------------------------------------------
CREATE TABLE leads (
    id              UUID          NOT NULL,
    tenant_id       UUID,
    name            VARCHAR(255)  NOT NULL,
    phone           VARCHAR(20)   NOT NULL,
    email           VARCHAR(255),
    origin          VARCHAR(255)  NOT NULL,
    origin_channel  VARCHAR(255),
    notes           VARCHAR(2000),
    status          VARCHAR(255)  NOT NULL,
    created_at      TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_leads PRIMARY KEY (id)
);

-- ------------------------------------------------------------
-- lead_vehicles (OneToMany Lead -> LeadVehicle)
-- ------------------------------------------------------------
CREATE TABLE lead_vehicles (
    id         UUID         NOT NULL,
    lead_id    UUID         NOT NULL,
    vehicle_id UUID         NOT NULL,
    name       VARCHAR(255),
    CONSTRAINT pk_lead_vehicles PRIMARY KEY (id),
    CONSTRAINT fk_lead_vehicles_lead FOREIGN KEY (lead_id) REFERENCES leads (id)
);

-- ------------------------------------------------------------
-- notifications
-- ------------------------------------------------------------
CREATE TABLE notifications (
    id          UUID          NOT NULL,
    tenant_id   UUID,
    lead_id     UUID,
    title       VARCHAR(255)  NOT NULL,
    body        VARCHAR(2000),
    read        BOOLEAN       NOT NULL,
    created_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_notifications PRIMARY KEY (id)
);
