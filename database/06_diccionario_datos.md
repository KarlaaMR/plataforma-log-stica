# Diccionario de datos

Base de datos PostgreSQL con PostGIS para la **Plataforma Logística para Banco
de Alimentos**. Los nombres de tablas y campos están en español.

## `usuario`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador de la cuenta. |
| `nombre` | `TEXT` | Obligatorio, no vacío | Nombre visible de la persona o cuenta. |
| `correo` | `TEXT` | Obligatorio, único, no vacío | Correo utilizado para iniciar sesión. |
| `contrasena_hash` | `TEXT` | Obligatorio, no vacío | Hash bcrypt de la contraseña; nunca se guarda la contraseña en claro. |
| `rol` | `TEXT` | Obligatorio; `donador`, `receptor` o `admin` | Rol de la cuenta. |
| `token_notificacion` | `TEXT` | Opcional | Token de Expo Push Notifications. |
| `creado_en` | `TIMESTAMPTZ` | Obligatorio, valor predeterminado `now()` | Fecha y hora de creación. |

## `donador`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador del perfil de donador. |
| `usuario_id` | `BIGINT` | Obligatorio, único, FK a `usuario.id`, borrado en cascada | Cuenta asociada; cada cuenta tiene como máximo un perfil de donador. |
| `razon_social` | `TEXT` | Obligatorio, no vacío | Nombre del negocio o productor. |
| `tipo` | `TEXT` | Obligatorio; `supermercado`, `restaurante`, `central_abasto` o `productor` | Tipo de donador. |
| `telefono` | `TEXT` | Obligatorio, no vacío | Teléfono de contacto. |
| `direccion` | `TEXT` | Obligatorio, no vacío | Dirección del establecimiento. |
| `ubicacion` | `GEOGRAPHY(Point, 4326)` | Obligatorio | Coordenadas geográficas; PostGIS recibe longitud y después latitud. |

## `receptor`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador del perfil de receptor. |
| `usuario_id` | `BIGINT` | Obligatorio, único, FK a `usuario.id`, borrado en cascada | Cuenta asociada; cada cuenta tiene como máximo un perfil de receptor. |
| `nombre_organizacion` | `TEXT` | Obligatorio, no vacío | Nombre del banco de alimentos, albergue o comedor. |
| `tipo` | `TEXT` | Obligatorio; `banco_alimentos`, `albergue` o `comedor` | Tipo de organización receptora. |
| `capacidad` | `INTEGER` | Obligatorio, mayor que cero | Capacidad declarada por la organización. |
| `telefono` | `TEXT` | Obligatorio, no vacío | Teléfono de contacto. |
| `direccion` | `TEXT` | Obligatorio, no vacío | Dirección de la organización. |
| `ubicacion` | `GEOGRAPHY(Point, 4326)` | Obligatorio | Coordenadas geográficas; PostGIS recibe longitud y después latitud. |

## `categoria_alimento`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador de la categoría. |
| `nombre` | `TEXT` | Obligatorio, único, no vacío | Nombre de la categoría de alimentos. |

## `producto`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador del producto. |
| `nombre` | `TEXT` | Obligatorio, no vacío | Nombre del producto. |
| `categoria_id` | `BIGINT` | Obligatorio, FK a `categoria_alimento.id` | Categoría a la que pertenece. |
| `unidad_medida` | `TEXT` | Obligatorio; `kg`, `pieza`, `litro` o `caja` | Unidad utilizada para registrar cantidades. |
| `categoria_id`, `nombre` | — | Combinación única | Evita duplicar el mismo producto en una categoría. |

## `lote`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador del lote. |
| `producto_id` | `BIGINT` | Obligatorio, FK a `producto.id` | Producto incluido en el lote. |
| `donador_id` | `BIGINT` | Obligatorio, FK a `donador.id` | Donador que ofrece el lote. |
| `cantidad` | `NUMERIC(12, 3)` | Obligatorio, mayor que cero | Cantidad disponible, expresada en la unidad del producto. |
| `fecha_registro` | `DATE` | Obligatorio, predeterminada al día actual | Fecha de registro del lote. |
| `fecha_caducidad` | `DATE` | Obligatorio, igual o posterior a `fecha_registro` | Fecha de caducidad. |
| `estatus` | `TEXT` | Obligatorio; `disponible`, `asignado`, `entregado` o `vencido` | Estado actual del lote. |

La urgencia se calcula a partir de los días entre `fecha_caducidad` y el día
actual: **crítico**, de 0 a 2 días; **próximo**, de 3 a 7 días; **normal**, más
de 7 días. Los lotes cuya fecha ya pasó deben tratarse como vencidos.

## `necesidad`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador de la necesidad. |
| `receptor_id` | `BIGINT` | Obligatorio, FK a `receptor.id`, borrado en cascada | Receptor que registra la necesidad. |
| `categoria_id` | `BIGINT` | Obligatorio, FK a `categoria_alimento.id` | Categoría de alimento requerida. |
| `cantidad_requerida` | `NUMERIC(12, 3)` | Obligatorio, mayor que cero | Cantidad solicitada. |
| `vigencia` | `DATE` | Obligatorio | Fecha hasta la que aplica la necesidad. |
| `activa` | `BOOLEAN` | Obligatorio, predeterminado `TRUE` | Indica si la necesidad está activa. |

## `donacion`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador de la asignación de alimentos. |
| `lote_id` | `BIGINT` | Obligatorio, FK a `lote.id` | Lote del que proviene la donación. |
| `receptor_id` | `BIGINT` | Obligatorio, FK a `receptor.id` | Receptor asignado. |
| `cantidad_asignada` | `NUMERIC(12, 3)` | Obligatorio, mayor que cero | Cantidad del lote asignada. |
| `estado` | `TEXT` | Obligatorio; `asignada`, `recolectada`, `entregada` o `cancelada` | Estado de la donación. |
| `fecha_asignacion` | `TIMESTAMPTZ` | Obligatorio, predeterminada a `now()` | Momento de la asignación. |
| `fecha_recoleccion` | `TIMESTAMPTZ` | Opcional, igual o posterior a la asignación | Momento de recolección. |
| `fecha_entrega` | `TIMESTAMPTZ` | Opcional, igual o posterior a la recolección o asignación | Momento de entrega. |

## `notificacion`

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `BIGINT` | Llave primaria, identidad | Identificador de la notificación. |
| `usuario_id` | `BIGINT` | Obligatorio, FK a `usuario.id`, borrado en cascada | Usuario que recibe la notificación. |
| `tipo` | `TEXT` | Obligatorio, no vacío | Tipo de evento que originó la notificación. |
| `mensaje` | `TEXT` | Obligatorio, no vacío | Texto de la notificación. |
| `referencia_id` | `BIGINT` | Opcional | Identificador relacionado; no tiene FK porque puede apuntar a distintas entidades. |
| `fecha` | `TIMESTAMPTZ` | Obligatorio, predeterminada a `now()` | Momento de creación de la notificación. |
| `leida` | `BOOLEAN` | Obligatorio, predeterminado `FALSE` | Indica si el usuario ya la leyó. |

## Índices

`02_indices.sql` crea un índice B-tree para estado y caducidad de lotes, otro
para categoría y vigencia de necesidades, y dos índices GiST para las
ubicaciones de donadores y receptores.

## Cuentas de prueba

`03_semilla.sql` crea un administrador, dos donadores y dos receptores. Las
cuentas usan la contraseña de demostración `123456`; el script guarda su hash,
no la contraseña en claro. También carga seis categorías y 30 productos.

El script genera el hash con `pgcrypto`:

```sql
SELECT crypt('123456', gen_salt('bf', 10));
```

La salida es un hash bcrypt compatible con `bcrypt.compare()` en Node.js. Si
necesitas generarlo desde el backend después de instalar `bcrypt`, ejecuta:

```bash
node -e "require('bcrypt').hash('123456', 10).then(console.log)"
```

El correo de prueba del administrador es `admin@prueba.local`. Los correos de
las otras cuatro cuentas aparecen en `03_semilla.sql`. Todas comparten la
contraseña de demostración indicada.

## Ejecución en Supabase

1. Abre el proyecto de Supabase y entra a **SQL Editor**.
2. Copia y ejecuta el contenido completo de `01_esquema.sql`.
3. En una consulta nueva, ejecuta `02_indices.sql`.
4. En una consulta nueva, ejecuta `03_semilla.sql`.
5. En una consulta nueva, ejecuta `04_datos_prueba.sql`.
6. En una consulta nueva, ejecuta `05_rendimiento.sql`. Compara la primera
   medición (sin índices) con la segunda (con índices); el script vuelve a
   crear los cuatro índices al terminar.

`04_datos_prueba.sql` agrega 100 receptores aleatorios además de los dos
receptores de demostración, para un total de 102. También inserta 2,000 lotes
con fechas de caducidad desde hoy hasta 30 días después, asociados a los dos
donadores de demostración. Ejecuta este archivo una sola vez en una base limpia:
cada ejecución agrega otros 100 receptores de prueba y otros 2,000 lotes.
