-- Fase 1: categorías, productos y cuentas de demostración.
-- Ejecutar después de 01_esquema.sql y 02_indices.sql.
-- Las cuentas de prueba usan la contraseña 123456. El hash se genera con bcrypt
-- mediante pgcrypto; la aplicación puede validarlo con bcrypt.compare().

CREATE EXTENSION IF NOT EXISTS pgcrypto;

BEGIN;

INSERT INTO categoria_alimento (nombre)
VALUES
    ('perecederos'),
    ('enlatados'),
    ('frutas y verduras'),
    ('panificados'),
    ('lácteos'),
    ('granos')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO producto (nombre, categoria_id, unidad_medida)
SELECT datos.nombre, categoria.id, datos.unidad_medida
FROM (
    VALUES
        ('Carne de res', 'perecederos', 'kg'),
        ('Pollo', 'perecederos', 'kg'),
        ('Pescado', 'perecederos', 'kg'),
        ('Huevo', 'perecederos', 'caja'),
        ('Embutido', 'perecederos', 'kg'),
        ('Frijoles enlatados', 'enlatados', 'pieza'),
        ('Atún enlatado', 'enlatados', 'pieza'),
        ('Elote enlatado', 'enlatados', 'pieza'),
        ('Tomate enlatado', 'enlatados', 'pieza'),
        ('Verduras enlatadas', 'enlatados', 'pieza'),
        ('Jitomate', 'frutas y verduras', 'kg'),
        ('Plátano', 'frutas y verduras', 'kg'),
        ('Manzana', 'frutas y verduras', 'kg'),
        ('Zanahoria', 'frutas y verduras', 'kg'),
        ('Papa', 'frutas y verduras', 'kg'),
        ('Pan de caja', 'panificados', 'pieza'),
        ('Bolillo', 'panificados', 'pieza'),
        ('Tortilla de maíz', 'panificados', 'kg'),
        ('Galletas', 'panificados', 'caja'),
        ('Pan dulce', 'panificados', 'pieza'),
        ('Leche', 'lácteos', 'litro'),
        ('Queso', 'lácteos', 'kg'),
        ('Yogur', 'lácteos', 'litro'),
        ('Crema', 'lácteos', 'litro'),
        ('Mantequilla', 'lácteos', 'pieza'),
        ('Arroz', 'granos', 'kg'),
        ('Frijol negro', 'granos', 'kg'),
        ('Lenteja', 'granos', 'kg'),
        ('Avena', 'granos', 'kg'),
        ('Maíz en grano', 'granos', 'kg')
) AS datos(nombre, categoria_nombre, unidad_medida)
JOIN categoria_alimento AS categoria
    ON categoria.nombre = datos.categoria_nombre
ON CONFLICT (categoria_id, nombre)
DO UPDATE SET unidad_medida = EXCLUDED.unidad_medida;

WITH contrasena_demo AS (
    SELECT crypt('123456', gen_salt('bf', 10)) AS hash
),
usuarios_semilla(nombre, correo, rol) AS (
    VALUES
        ('Administración de prueba', 'admin@prueba.local', 'admin'),
        ('Donador supermercado de prueba', 'donador.supermercado@prueba.local', 'donador'),
        ('Donador restaurante de prueba', 'donador.restaurante@prueba.local', 'donador'),
        ('Receptor banco de alimentos de prueba', 'receptor.banco@prueba.local', 'receptor'),
        ('Receptor comedor de prueba', 'receptor.comedor@prueba.local', 'receptor')
)
INSERT INTO usuario (nombre, correo, contrasena_hash, rol)
SELECT usuarios_semilla.nombre,
       usuarios_semilla.correo,
       contrasena_demo.hash,
       usuarios_semilla.rol
FROM usuarios_semilla
CROSS JOIN contrasena_demo
ON CONFLICT (correo)
DO UPDATE SET
    nombre = EXCLUDED.nombre,
    contrasena_hash = EXCLUDED.contrasena_hash,
    rol = EXCLUDED.rol;

INSERT INTO donador (
    usuario_id,
    razon_social,
    tipo,
    telefono,
    direccion,
    ubicacion
)
SELECT usuario.id,
       datos.razon_social,
       datos.tipo,
       datos.telefono,
       datos.direccion,
       ST_SetSRID(ST_MakePoint(datos.longitud, datos.latitud), 4326)::GEOGRAPHY
FROM (
    VALUES
        (
            'donador.supermercado@prueba.local',
            'Supermercado de prueba',
            'supermercado',
            '9930000101',
            'Zona centro, Villahermosa, Tabasco',
            -92.9475::DOUBLE PRECISION,
            17.9895::DOUBLE PRECISION
        ),
        (
            'donador.restaurante@prueba.local',
            'Restaurante de prueba',
            'restaurante',
            '9930000102',
            'Colonia Gil y Sáenz, Villahermosa, Tabasco',
            -92.9540::DOUBLE PRECISION,
            17.9940::DOUBLE PRECISION
        )
) AS datos(correo, razon_social, tipo, telefono, direccion, longitud, latitud)
JOIN usuario
    ON usuario.correo = datos.correo
ON CONFLICT (usuario_id)
DO UPDATE SET
    razon_social = EXCLUDED.razon_social,
    tipo = EXCLUDED.tipo,
    telefono = EXCLUDED.telefono,
    direccion = EXCLUDED.direccion,
    ubicacion = EXCLUDED.ubicacion;

INSERT INTO receptor (
    usuario_id,
    nombre_organizacion,
    tipo,
    capacidad,
    telefono,
    direccion,
    ubicacion
)
SELECT usuario.id,
       datos.nombre_organizacion,
       datos.tipo,
       datos.capacidad,
       datos.telefono,
       datos.direccion,
       ST_SetSRID(ST_MakePoint(datos.longitud, datos.latitud), 4326)::GEOGRAPHY
FROM (
    VALUES
        (
            'receptor.banco@prueba.local',
            'Banco de alimentos de prueba',
            'banco_alimentos',
            1200,
            '9930000201',
            'Colonia Atasta, Villahermosa, Tabasco',
            -92.9410::DOUBLE PRECISION,
            17.9855::DOUBLE PRECISION
        ),
        (
            'receptor.comedor@prueba.local',
            'Comedor comunitario de prueba',
            'comedor',
            250,
            '9930000202',
            'Colonia Centro, Villahermosa, Tabasco',
            -92.9510::DOUBLE PRECISION,
            17.9920::DOUBLE PRECISION
        )
) AS datos(correo, nombre_organizacion, tipo, capacidad, telefono, direccion, longitud, latitud)
JOIN usuario
    ON usuario.correo = datos.correo
ON CONFLICT (usuario_id)
DO UPDATE SET
    nombre_organizacion = EXCLUDED.nombre_organizacion,
    tipo = EXCLUDED.tipo,
    capacidad = EXCLUDED.capacidad,
    telefono = EXCLUDED.telefono,
    direccion = EXCLUDED.direccion,
    ubicacion = EXCLUDED.ubicacion;

COMMIT;
