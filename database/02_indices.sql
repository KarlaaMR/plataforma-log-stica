-- Fase 1: índices solicitados para consultar lotes, necesidades y ubicaciones.
-- Ejecutar después de 01_esquema.sql.

CREATE INDEX IF NOT EXISTS idx_lote_estatus_fecha_caducidad
    ON lote (estatus, fecha_caducidad);

CREATE INDEX IF NOT EXISTS idx_necesidad_categoria_vigencia
    ON necesidad (categoria_id, vigencia);

CREATE INDEX IF NOT EXISTS idx_donador_ubicacion
    ON donador USING GIST (ubicacion);

CREATE INDEX IF NOT EXISTS idx_receptor_ubicacion
    ON receptor USING GIST (ubicacion);
