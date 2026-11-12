-- Fase 1: genera 2,000 lotes y 100 receptores aleatorios de prueba.
-- Ejecutar después de 03_semilla.sql.
-- Los 100 receptores de este archivo se agregan a los 2 receptores de la semilla.
-- Sus ubicaciones quedan dentro de un radio aproximado de 3.5 km del centro indicado.

BEGIN;

WITH receptores_generados AS (
    SELECT serie.numero,
           'Receptor de prueba ' || lpad(serie.numero::TEXT, 3, '0') AS nombre_usuario,
           'receptor.auto.' || lpad(serie.numero::TEXT, 3, '0') || '@prueba.local' AS correo,
           'Organización receptora ' || lpad(serie.numero::TEXT, 3, '0') AS organizacion,
           (ARRAY['banco_alimentos', 'albergue', 'comedor'])[
               1 + floor(random() * 3)::INTEGER
           ] AS tipo,
           50 + floor(random() * 1951)::INTEGER AS capacidad,
           '993' || lpad((1000000 + serie.numero)::TEXT, 7, '0') AS telefono,
           'Dirección de prueba ' || serie.numero || ', Villahermosa, Tabasco' AS direccion,
           -92.9475 + (random() - 0.5) * 0.04 AS longitud,
           17.9895 + (random() - 0.5) * 0.04 AS latitud
    FROM generate_series(1, 100) AS serie(numero)
),
usuarios_creados AS (
    INSERT INTO usuario (nombre, correo, contrasena_hash, rol)
    SELECT nombre_usuario,
           correo,
           crypt('123456', gen_salt('bf', 10)),
           'receptor'
    FROM receptores_generados
    ON CONFLICT (correo)
    DO UPDATE SET
        nombre = EXCLUDED.nombre,
        rol = EXCLUDED.rol
    RETURNING id, correo
)
INSERT INTO receptor (
    usuario_id,
    nombre_organizacion,
    tipo,
    capacidad,
    telefono,
    direccion,
    ubicacion
)
SELECT usuarios_creados.id,
       receptores_generados.organizacion,
       receptores_generados.tipo,
       receptores_generados.capacidad,
       receptores_generados.telefono,
       receptores_generados.direccion,
       ST_SetSRID(
           ST_MakePoint(receptores_generados.longitud, receptores_generados.latitud),
           4326
       )::GEOGRAPHY
FROM receptores_generados
JOIN usuarios_creados
    ON usuarios_creados.correo = receptores_generados.correo
ON CONFLICT (usuario_id)
DO UPDATE SET
    nombre_organizacion = EXCLUDED.nombre_organizacion,
    tipo = EXCLUDED.tipo,
    capacidad = EXCLUDED.capacidad,
    telefono = EXCLUDED.telefono,
    direccion = EXCLUDED.direccion,
    ubicacion = EXCLUDED.ubicacion;

WITH productos_disponibles AS (
    SELECT array_agg(id ORDER BY id) AS ids
    FROM producto
),
donadores_disponibles AS (
    SELECT array_agg(id ORDER BY id) AS ids
    FROM donador
),
lotes_generados AS (
    SELECT serie.numero,
           CURRENT_DATE + floor(random() * 31)::INTEGER AS fecha_caducidad
    FROM generate_series(1, 2000) AS serie(numero)
)
INSERT INTO lote (
    producto_id,
    donador_id,
    cantidad,
    fecha_registro,
    fecha_caducidad,
    estatus
)
SELECT productos_disponibles.ids[
           1 + floor(random() * cardinality(productos_disponibles.ids))::INTEGER
       ],
       donadores_disponibles.ids[
           1 + floor(random() * cardinality(donadores_disponibles.ids))::INTEGER
       ],
       round((1 + random() * 499)::NUMERIC, 3),
       lotes_generados.fecha_caducidad - floor(random() * 16)::INTEGER,
       lotes_generados.fecha_caducidad,
       'disponible'
FROM lotes_generados
CROSS JOIN productos_disponibles
CROSS JOIN donadores_disponibles
WHERE cardinality(productos_disponibles.ids) > 0
  AND cardinality(donadores_disponibles.ids) > 0;

COMMIT;
