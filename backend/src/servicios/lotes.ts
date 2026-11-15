import type { PoolClient } from "pg";
import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { obtenerSemaforo, type SemaforoUrgencia } from "../utils/semaforo.js";
import { ejecutarTransaccion } from "../utils/transaccion.js";
import { registrarError } from "../utils/registrador.js";
import {
  enviarPushExpo,
  guardarNotificacionesEnTransaccion,
} from "./notificaciones.js";
import type {
  DatosCrearLote,
  DatosListarLotes,
  DatosRadioCercano,
} from "./esquemasLogistica.js";

interface LoteBase {
  id: string;
  producto_id: string;
  producto: string;
  categoria: string;
  cantidad: string | number;
  unidad_medida: string;
  fecha_caducidad: string;
  estatus: "disponible" | "asignado" | "entregado" | "vencido";
  dias_restantes: number;
}

export interface LoteRespuesta extends Omit<LoteBase, "cantidad"> {
  cantidad: number;
  semaforo: SemaforoUrgencia;
}

interface LoteCercanoBase extends LoteBase {
  distancia_km: string | number;
  donador_nombre: string;
  latitud: number;
  longitud: number;
}

interface LoteCercanoDetalleBase extends LoteCercanoBase {
  donador_direccion: string;
  donador_telefono: string;
}

export interface LoteCercano extends LoteRespuesta {
  distancia_km: number;
  donador_nombre: string;
  latitud: number;
  longitud: number;
}

export interface LoteCercanoDetalle extends LoteCercano {
  donador_direccion: string;
  donador_telefono: string;
}

interface ReceptoresCompatibles {
  usuario_id: string;
}

function formatearLote(lote: LoteBase): LoteRespuesta {
  const dias = Number(lote.dias_restantes);

  return {
    ...lote,
    cantidad: Number(lote.cantidad),
    dias_restantes: dias,
    semaforo: obtenerSemaforo(dias),
  };
}

async function consultarLotesDonador(
  idUsuario: string,
  filtros: DatosListarLotes,
  idLote?: string,
  limite?: number,
): Promise<LoteRespuesta[]> {
  const parametros: Array<string | number> = [idUsuario];
  let condicionEstatus = "";
  let condicionId = "";
  let condicionLimite = "";
  let condicionNoVencido = "";

  if (filtros.estatus) {
    parametros.push(filtros.estatus);
    condicionEstatus = `AND lote.estatus = $${parametros.length}`;
  }

  if (idLote) {
    parametros.push(idLote);
    condicionId = `AND lote.id = $${parametros.length}`;
  }

  if (limite) {
    parametros.push(limite);
    condicionLimite = `LIMIT $${parametros.length}`;
    condicionNoVencido = "AND lote.fecha_caducidad >= CURRENT_DATE";
  }

  const resultado = await grupoConexiones.query<LoteBase>(
    `SELECT
       lote.id,
       producto.id AS producto_id,
       producto.nombre AS producto,
       categoria_alimento.nombre AS categoria,
       lote.cantidad,
       producto.unidad_medida,
       lote.fecha_caducidad,
       lote.estatus,
       (lote.fecha_caducidad - CURRENT_DATE)::INT AS dias_restantes
     FROM lote
     JOIN donador
       ON donador.id = lote.donador_id
     JOIN producto
       ON producto.id = lote.producto_id
     JOIN categoria_alimento
       ON categoria_alimento.id = producto.categoria_id
     WHERE donador.usuario_id = $1
       ${condicionNoVencido}
       ${condicionEstatus}
       ${condicionId}
     ORDER BY lote.fecha_caducidad ASC, lote.id ASC
     ${condicionLimite}`,
    parametros,
  );

  return resultado.rows.map(formatearLote);
}

export async function crearLote(
  idUsuario: string,
  datos: DatosCrearLote,
): Promise<LoteRespuesta> {
  const resultado = await ejecutarTransaccion(async (cliente) => {
    const donador = await cliente.query<{ id: string }>(
      "SELECT id FROM donador WHERE usuario_id = $1",
      [idUsuario],
    );

    if (!donador.rows[0]) {
      throw new ErrorAplicacion(404, "No se encontró el perfil de donador.");
    }

    const fechaValida = await cliente.query<{ valida: boolean }>(
      "SELECT $1::DATE >= CURRENT_DATE AS valida",
      [datos.fecha_caducidad],
    );

    if (!fechaValida.rows[0]?.valida) {
      throw new ErrorAplicacion(
        400,
        "La fecha de caducidad no puede estar en el pasado.",
      );
    }

    const producto = await cliente.query<{ id: string }>(
      "SELECT id FROM producto WHERE id = $1",
      [datos.producto_id],
    );

    if (!producto.rows[0]) {
      throw new ErrorAplicacion(404, "No se encontró el producto.");
    }

    const loteInsertado = await cliente.query<{ id: string }>(
      `INSERT INTO lote (producto_id, donador_id, cantidad, fecha_caducidad)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        datos.producto_id,
        donador.rows[0].id,
        datos.cantidad,
        datos.fecha_caducidad,
      ],
    );

    const idLote = loteInsertado.rows[0]?.id;

    if (!idLote) {
      throw new ErrorAplicacion(500, "No se pudo crear el lote.");
    }

    const receptores = await cliente.query<ReceptoresCompatibles>(
      `SELECT DISTINCT receptor.usuario_id
       FROM necesidad
       JOIN receptor
         ON receptor.id = necesidad.receptor_id
       JOIN lote
         ON lote.id = $1
       JOIN producto
         ON producto.id = lote.producto_id
       JOIN donador
         ON donador.id = lote.donador_id
       WHERE necesidad.activa = TRUE
         AND necesidad.vigencia >= CURRENT_DATE
         AND necesidad.categoria_id = producto.categoria_id
         AND necesidad.cantidad_requerida <= lote.cantidad
         AND lote.estatus = 'disponible'
         AND ST_DWithin(receptor.ubicacion, donador.ubicacion, 10000)`,
      [idLote],
    );

    const idsReceptores = receptores.rows.map((fila) => fila.usuario_id);

    await guardarNotificacionesEnTransaccion(
      cliente,
      idsReceptores,
      "nueva_donacion_cercana",
      "Nueva donación cercana",
      idLote,
    );

    const lote = await consultarLoteEnTransaccion(cliente, idLote);
    return { lote, idsReceptores };
  });

  if (resultado.idsReceptores.length > 0) {
    try {
      await enviarPushExpo(
        resultado.idsReceptores,
        "Nueva donación cercana",
        "Nueva donación cercana",
        resultado.lote.id,
      );
    } catch (error) {
      registrarError("No se pudo consultar el envío de avisos del lote.", error);
    }
  }

  return resultado.lote;
}

async function consultarLoteEnTransaccion(
  cliente: PoolClient,
  idLote: string,
): Promise<LoteRespuesta> {
  const resultado = await cliente.query<LoteBase>(
    `SELECT
       lote.id,
       producto.id AS producto_id,
       producto.nombre AS producto,
       categoria_alimento.nombre AS categoria,
       lote.cantidad,
       producto.unidad_medida,
       lote.fecha_caducidad,
       lote.estatus,
       (lote.fecha_caducidad - CURRENT_DATE)::INT AS dias_restantes
     FROM lote
     JOIN producto
       ON producto.id = lote.producto_id
     JOIN categoria_alimento
       ON categoria_alimento.id = producto.categoria_id
     WHERE lote.id = $1`,
    [idLote],
  );

  const lote = resultado.rows[0];

  if (!lote) {
    throw new ErrorAplicacion(404, "No se encontró el lote creado.");
  }

  return formatearLote(lote);
}

export async function listarLotesDonador(
  idUsuario: string,
  filtros: DatosListarLotes,
): Promise<LoteRespuesta[]> {
  return consultarLotesDonador(idUsuario, filtros);
}

export async function obtenerLoteDonador(
  idUsuario: string,
  idLote: string,
): Promise<LoteRespuesta> {
  const lotes = await consultarLotesDonador(
    idUsuario,
    {},
    idLote,
    1,
  );
  const lote = lotes[0];

  if (!lote) {
    throw new ErrorAplicacion(404, "No se encontró el lote.");
  }

  return lote;
}

export async function obtenerResumenDonador(
  idUsuario: string,
): Promise<{
  lotes_disponibles: number;
  lotes_criticos: number;
  donaciones_en_proceso: number;
  donaciones_entregadas: number;
  lotes_mas_urgentes: LoteRespuesta[];
}> {
  const resultado = await grupoConexiones.query<{
    lotes_disponibles: number;
    lotes_criticos: number;
    donaciones_en_proceso: number;
    donaciones_entregadas: number;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE lote.estatus = 'disponible')::INT
         AS lotes_disponibles,
       COUNT(*) FILTER (
         WHERE lote.estatus = 'disponible'
           AND lote.fecha_caducidad BETWEEN CURRENT_DATE
             AND CURRENT_DATE + 2
       )::INT AS lotes_criticos,
       (
         SELECT COUNT(*)::INT
         FROM donacion
         JOIN lote AS lote_donado
           ON lote_donado.id = donacion.lote_id
         JOIN donador AS donador_donado
           ON donador_donado.id = lote_donado.donador_id
         WHERE donador_donado.usuario_id = $1
           AND donacion.estado IN ('asignada', 'recolectada')
       ) AS donaciones_en_proceso,
       (
         SELECT COUNT(*)::INT
         FROM donacion
         JOIN lote AS lote_entregado
           ON lote_entregado.id = donacion.lote_id
         JOIN donador AS donador_entregado
           ON donador_entregado.id = lote_entregado.donador_id
         WHERE donador_entregado.usuario_id = $1
           AND donacion.estado = 'entregada'
       ) AS donaciones_entregadas
     FROM lote
     JOIN donador
       ON donador.id = lote.donador_id
     WHERE donador.usuario_id = $1`,
    [idUsuario],
  );

  return {
    ...resultado.rows[0],
    lotes_mas_urgentes: await consultarLotesDonador(
      idUsuario,
      { estatus: "disponible" },
      undefined,
      3,
    ),
  };
}

export async function listarLotesCercanos(
  idUsuario: string,
  filtros: DatosRadioCercano,
): Promise<LoteCercano[]> {
  const resultado = await grupoConexiones.query<LoteCercanoBase>(
    `SELECT
       lote.id,
       producto.id AS producto_id,
       producto.nombre AS producto,
       categoria_alimento.nombre AS categoria,
       lote.cantidad,
       producto.unidad_medida,
       lote.fecha_caducidad,
       lote.estatus,
       (lote.fecha_caducidad - CURRENT_DATE)::INT AS dias_restantes,
       ST_Distance(receptor.ubicacion, donador.ubicacion) / 1000.0
         AS distancia_km,
       donador.razon_social AS donador_nombre,
       ST_Y(donador.ubicacion::GEOMETRY) AS latitud,
       ST_X(donador.ubicacion::GEOMETRY) AS longitud
     FROM receptor
     JOIN lote
       ON lote.estatus = 'disponible'
     JOIN donador
       ON donador.id = lote.donador_id
     JOIN producto
       ON producto.id = lote.producto_id
     JOIN categoria_alimento
       ON categoria_alimento.id = producto.categoria_id
     WHERE receptor.usuario_id = $1
       AND lote.fecha_caducidad >= CURRENT_DATE
       AND ST_DWithin(
         receptor.ubicacion,
         donador.ubicacion,
         $2::DOUBLE PRECISION * 1000
       )
     ORDER BY lote.fecha_caducidad ASC, distancia_km ASC, lote.id ASC`,
    [idUsuario, filtros.radio_km],
  );

  return resultado.rows.map(formatearLoteCercano);
}

export async function obtenerLoteCercano(
  idUsuario: string,
  idLote: string,
): Promise<LoteCercanoDetalle> {
  const resultado = await grupoConexiones.query<LoteCercanoDetalleBase>(
    `SELECT
       lote.id,
       producto.id AS producto_id,
       producto.nombre AS producto,
       categoria_alimento.nombre AS categoria,
       lote.cantidad,
       producto.unidad_medida,
       lote.fecha_caducidad,
       lote.estatus,
       (lote.fecha_caducidad - CURRENT_DATE)::INT AS dias_restantes,
       ST_Distance(receptor.ubicacion, donador.ubicacion) / 1000.0
         AS distancia_km,
       donador.razon_social AS donador_nombre,
       donador.direccion AS donador_direccion,
       donador.telefono AS donador_telefono,
       ST_Y(donador.ubicacion::GEOMETRY) AS latitud,
       ST_X(donador.ubicacion::GEOMETRY) AS longitud
     FROM receptor
     JOIN lote
       ON lote.id = $2
      AND lote.estatus = 'disponible'
      AND lote.fecha_caducidad >= CURRENT_DATE
     JOIN donador
       ON donador.id = lote.donador_id
     JOIN producto
       ON producto.id = lote.producto_id
     JOIN categoria_alimento
       ON categoria_alimento.id = producto.categoria_id
     WHERE receptor.usuario_id = $1
       AND ST_DWithin(receptor.ubicacion, donador.ubicacion, 20000)
     LIMIT 1`,
    [idUsuario, idLote],
  );

  const lote = resultado.rows[0];
  if (!lote) {
    throw new ErrorAplicacion(404, "No se encontró la donación cercana.");
  }

  return {
    ...formatearLoteCercano(lote),
    donador_direccion: lote.donador_direccion,
    donador_telefono: lote.donador_telefono,
  };
}

function formatearLoteCercano(lote: LoteCercanoBase): LoteCercano {
  return {
    ...formatearLote(lote),
    distancia_km: Number(lote.distancia_km),
    donador_nombre: lote.donador_nombre,
    latitud: Number(lote.latitud),
    longitud: Number(lote.longitud),
  };
}

export async function obtenerResumenReceptor(
  idUsuario: string,
): Promise<{
  donaciones_cercanas: number;
  necesidades_activas: number;
  donaciones_en_camino: number;
  donaciones_recibidas: number;
}> {
  const resultado = await grupoConexiones.query<{
    donaciones_cercanas: number;
    necesidades_activas: number;
    donaciones_en_camino: number;
    donaciones_recibidas: number;
  }>(
    `SELECT
       (
         SELECT COUNT(*)::INT
         FROM receptor AS receptor_cercano
         JOIN lote
           ON lote.estatus = 'disponible'
         JOIN donador
           ON donador.id = lote.donador_id
         WHERE receptor_cercano.usuario_id = $1
           AND lote.fecha_caducidad >= CURRENT_DATE
           AND ST_DWithin(
             receptor_cercano.ubicacion,
             donador.ubicacion,
             10000
           )
       ) AS donaciones_cercanas,
       (
         SELECT COUNT(*)::INT
         FROM necesidad
         JOIN receptor
           ON receptor.id = necesidad.receptor_id
         WHERE receptor.usuario_id = $1
           AND necesidad.activa = TRUE
       ) AS necesidades_activas,
       COUNT(*) FILTER (
         WHERE donacion.estado = 'recolectada'
       )::INT AS donaciones_en_camino,
       COUNT(*) FILTER (
         WHERE donacion.estado = 'entregada'
       )::INT AS donaciones_recibidas
     FROM receptor
     LEFT JOIN donacion
       ON donacion.receptor_id = receptor.id
     WHERE receptor.usuario_id = $1
     GROUP BY receptor.id`,
    [idUsuario],
  );

  if (!resultado.rows[0]) {
    throw new ErrorAplicacion(404, "No se encontró el perfil de receptor.");
  }

  return resultado.rows[0];
}
