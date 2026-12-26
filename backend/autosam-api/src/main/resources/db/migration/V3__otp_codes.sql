-- ============================================================
-- V3__otp_codes.sql
-- Persistencia de códigos OTP (Fase 1 · RF-01.2).
--
-- Antes el OTP vivía en un ConcurrentHashMap en memoria dentro de
-- AuthService: al reiniciar/redeployar el contenedor se perdían los
-- códigos pendientes. Esta tabla los persiste para que sobrevivan
-- reinicios y funcionen con múltiples instancias.
--
-- Migración ADITIVA: solo crea la tabla nueva, no toca las previas.
-- ============================================================

CREATE TABLE otp_codes (
    id          UUID          NOT NULL,
    phone       VARCHAR(255)  NOT NULL,
    code_hash   VARCHAR(64)   NOT NULL,
    expires_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    attempts    INTEGER       NOT NULL DEFAULT 0,
    verified    BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_otp_codes PRIMARY KEY (id)
);

CREATE INDEX idx_otp_codes_phone ON otp_codes (phone);
CREATE INDEX idx_otp_codes_expires_at ON otp_codes (expires_at);
