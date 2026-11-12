import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";
import type { RolUsuario } from "../utils/tipos.js";

interface ReporteDonadorBase {
  kg_donados: string | number;
  kg_entregados: string | number;
  donaciones_entregadas: number;
  lotes_aprovechados: number;
  lotes_vencidos: number;
  porcentaje_lotes_aprovechados: string | number;
}

interface ReporteReceptorBase {
  kg_recibidos: string | number;
  donaciones_recibidas: number;
}

export async function obtenerReporte(
  idUsuario: string,
  rol: RolUsuario,
): Promise<Record<string, number>> {
  if (rol === "donador") {
    const resultado = await grupoConexiones.query<ReporteDonadorBase>(
      `WITH datos_donador AS (
         SELECT id
         FROM donador
         WHERE usuario_id = $1
       ),
       datos_donacion AS (
         SELECT
           COALESCE(SUM(donacion.cantidad_asignada) FILTER (
             WHERE producto.unidad_medida = 'kg'
               AND donacion.estado <> 'cancelada'
           ), 0) AS kg_donados,
           COALESCE(SUM(donacion.cantidad_asignada) FILTER (
             WHERE producto.unidad_medida = 'kg'
               AND donacion.estado = 'entregada'
           ), 0) AS kg_entregados,
           COUNT(*) FILTER (
             WHERE donacion.estado = 'entregada'
           )::INT AS donaciones_entregadas
         FROM datos_donador
         JOIN lote
           ON lote.donador_id = datos_donador.id
         JOIN producto
           ON producto.id = lote.producto_id
         LEFT JOIN donacion
           ON donacion.lote_id = lote.id
       ),
       datos_lotes AS (
         SELECT
           COUNT(*) FILTER (
             WHERE lote.estatus = 'entregado'
           )::INT AS lotes_aprovechados,
           COUNT(*) FILTER (
             WHERE lote.estatus = 'vencido'
           )::INT AS lotes_vencidos
         FROM datos_donador
         JOIN lote
           ON lote.donador_id = datos_donador.id
       )
       SELECT
         datos_donacion.kg_donados,
         datos_donacion.kg_entregados,
         datos_donacion.donaciones_entregadas,
         datos_lotes.lotes_aprovechados,
         datos_lotes.lotes_vencidos,
         CASE
           WHEN datos_lotes.lotes_aprovechados + datos_lotes.lotes_vencidos = 0
             THEN 0
           ELSE ROUND(
             datos_lotes.lotes_aprovechados::NUMERIC * 100
             / (datos_lotes.lotes_aprovechados + datos_lotes.lotes_vencidos),
             2
           )
         END AS porcentaje_lotes_aprovechados
       FROM datos_donacion
       CROSS JOIN datos_lotes`,
      [idUsuario],
    );

    const reporte = resultado.rows[0];

    if (!reporte) {
      throw new ErrorAplicacion(404, "No se encontró el perfil de donador.");
    }

    return {
      kg_donados: Number(reporte.kg_donados),
      kg_entregados: Number(reporte.kg_entregados),
      donaciones_entregadas: Number(reporte.donaciones_entregadas),
      lotes_aprovechados: Number(reporte.lotes_aprovechados),
      lotes_vencidos: Number(reporte.lotes_vencidos),
      porcentaje_lotes_aprovechados: Number(
        reporte.porcentaje_lotes_aprovechados,
      ),
    };
  }

  if (rol === "receptor") {
    const resultado = await grupoConexiones.query<ReporteReceptorBase>(
      `SELECT
         COALESCE(SUM(donacion.cantidad_asignada) FILTER (
           WHERE producto.unidad_medida = 'kg'
             AND donacion.estado = 'entregada'
         ), 0) AS kg_recibidos,
         COUNT(*) FILTER (
           WHERE donacion.estado = 'entregada'
         )::INT AS donaciones_recibidas
       FROM receptor
       LEFT JOIN donacion
         ON donacion.receptor_id = receptor.id
       LEFT JOIN lote
         ON lote.id = donacion.lote_id
       LEFT JOIN producto
         ON producto.id = lote.producto_id
       WHERE receptor.usuario_id = $1
       GROUP BY receptor.id`,
      [idUsuario],
    );

    const reporte = resultado.rows[0];

    if (!reporte) {
      throw new ErrorAplicacion(404, "No se encontró el perfil de receptor.");
    }

    return {
      kg_recibidos: Number(reporte.kg_recibidos),
      donaciones_recibidas: Number(reporte.donaciones_recibidas),
    };
  }

  throw new ErrorAplicacion(
    403,
    "Los reportes solo están disponibles para donadores y receptores.",
  );
}
