-- Fase 1: compara la consulta de lotes cercanos sin y con los índices solicitados.
-- Ejecutar después de 04_datos_prueba.sql.
-- En cada resultado anota: tipo de recorrido, filas estimadas/reales,
-- tiempo de planificación, tiempo de ejecución y bloques leídos/en caché.
-- El optimizador puede elegir un recorrido secuencial si estima que es más barato,
-- especialmente con solo 2,000 lotes; eso no significa que el índice esté mal creado.

-- Primera medición: elimina temporalmente los cuatro índices de 02_indices.sql.
DROP INDEX IF EXISTS idx_lote_estatus_fecha_caducidad;
DROP INDEX IF EXISTS idx_necesidad_categoria_vigencia;
DROP INDEX IF EXISTS idx_donador_ubicacion;
DROP INDEX IF EXISTS idx_receptor_ubicacion;

ANALYZE lote;
ANALYZE donador;
ANALYZE producto;

-- Registra el resultado como "sin índices".
EXPLAIN (ANALYZE, BUFFERS)
SELECT lote.id AS lote_id,
       producto.nombre AS producto,
       lote.cantidad,
       lote.fecha_caducidad,
       ST_Distance(
           donador.ubicacion,
           ST_SetSRID(ST_MakePoint(-92.9475, 17.9895), 4326)::GEOGRAPHY
       ) AS distancia_metros
FROM lote
JOIN producto
    ON producto.id = lote.producto_id
JOIN donador
    ON donador.id = lote.donador_id
WHERE lote.estatus = 'disponible'
  AND lote.fecha_caducidad >= CURRENT_DATE
  AND ST_DWithin(
      donador.ubicacion,
      ST_SetSRID(ST_MakePoint(-92.9475, 17.9895), 4326)::GEOGRAPHY,
      10000
  )
ORDER BY lote.fecha_caducidad ASC, distancia_metros ASC;

-- Segunda medición: vuelve a crear los mismos índices de 02_indices.sql.
CREATE INDEX IF NOT EXISTS idx_lote_estatus_fecha_caducidad
    ON lote (estatus, fecha_caducidad);
CREATE INDEX IF NOT EXISTS idx_necesidad_categoria_vigencia
    ON necesidad (categoria_id, vigencia);
CREATE INDEX IF NOT EXISTS idx_donador_ubicacion
    ON donador USING GIST (ubicacion);
CREATE INDEX IF NOT EXISTS idx_receptor_ubicacion
    ON receptor USING GIST (ubicacion);

ANALYZE lote;
ANALYZE donador;
ANALYZE producto;

-- Registra el resultado como "con índices" y compáralo con la primera medición.
EXPLAIN (ANALYZE, BUFFERS)
SELECT lote.id AS lote_id,
       producto.nombre AS producto,
       lote.cantidad,
       lote.fecha_caducidad,
       ST_Distance(
           donador.ubicacion,
           ST_SetSRID(ST_MakePoint(-92.9475, 17.9895), 4326)::GEOGRAPHY
       ) AS distancia_metros
FROM lote
JOIN producto
    ON producto.id = lote.producto_id
JOIN donador
    ON donador.id = lote.donador_id
WHERE lote.estatus = 'disponible'
  AND lote.fecha_caducidad >= CURRENT_DATE
  AND ST_DWithin(
      donador.ubicacion,
      ST_SetSRID(ST_MakePoint(-92.9475, 17.9895), 4326)::GEOGRAPHY,
      10000
  )
ORDER BY lote.fecha_caducidad ASC, distancia_metros ASC;
