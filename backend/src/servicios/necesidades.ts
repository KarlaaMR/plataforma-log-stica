import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { ejecutarTransaccion } from "../utils/transaccion.js";
import type { DatosCrearNecesidad } from "./esquemasLogistica.js";

export interface NecesidadRespuesta {
  id: string;
  categoria_id: string;
  categoria: string;
  cantidad_requerida: number;
  vigencia: string;
  activa: boolean;
}

interface NecesidadBase {
  id: string;
  categoria_id: string;
  categoria: string;
  cantidad_requerida: string | number;
  vigencia: string;
  activa: boolean;
}

function formatearNecesidad(necesidad: NecesidadBase): NecesidadRespuesta {
  return {
    ...necesidad,
    cantidad_requerida: Number(necesidad.cantidad_requerida),
  };
}

export async function crearNecesidad(
  idUsuario: string,
  datos: DatosCrearNecesidad,
): Promise<NecesidadRespuesta> {
  return ejecutarTransaccion(async (cliente) => {
    const receptor = await cliente.query<{ id: string }>(
      "SELECT id FROM receptor WHERE usuario_id = $1",
      [idUsuario],
    );

    if (!receptor.rows[0]) {
      throw new ErrorAplicacion(404, "No se encontró el perfil de receptor.");
    }

    const categoria = await cliente.query<{ id: string }>(
      "SELECT id FROM categoria_alimento WHERE id = $1",
      [datos.categoria_id],
    );

    if (!categoria.rows[0]) {
      throw new ErrorAplicacion(404, "No se encontró la categoría.");
    }

    const fechaValida = await cliente.query<{ valida: boolean }>(
      "SELECT $1::DATE >= CURRENT_DATE AS valida",
      [datos.vigencia],
    );

    if (!fechaValida.rows[0]?.valida) {
      throw new ErrorAplicacion(
        400,
        "La vigencia no puede estar en el pasado.",
      );
    }

    const insertada = await cliente.query<{ id: string }>(
      `INSERT INTO necesidad (
         receptor_id,
         categoria_id,
         cantidad_requerida,
         vigencia
       )
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        receptor.rows[0].id,
        datos.categoria_id,
        datos.cantidad_requerida,
        datos.vigencia,
      ],
    );

    const id = insertada.rows[0]?.id;

    if (!id) {
      throw new ErrorAplicacion(500, "No se pudo crear la necesidad.");
    }

    const necesidad = await consultarNecesidad(cliente, id);

    if (!necesidad) {
      throw new ErrorAplicacion(500, "No se pudo consultar la necesidad.");
    }

    return necesidad;
  });
}

async function consultarNecesidad(
  cliente: { query: typeof grupoConexiones.query },
  id: string,
): Promise<NecesidadRespuesta | null> {
  const resultado = await cliente.query<NecesidadBase>(
    `SELECT
       necesidad.id,
       necesidad.categoria_id,
       categoria_alimento.nombre AS categoria,
       necesidad.cantidad_requerida,
       necesidad.vigencia,
       necesidad.activa
     FROM necesidad
     JOIN categoria_alimento
       ON categoria_alimento.id = necesidad.categoria_id
     WHERE necesidad.id = $1`,
    [id],
  );

  const necesidad = resultado.rows[0];
  return necesidad ? formatearNecesidad(necesidad) : null;
}

export async function listarNecesidades(
  idUsuario: string,
): Promise<NecesidadRespuesta[]> {
  const resultado = await grupoConexiones.query<NecesidadBase>(
    `SELECT
       necesidad.id,
       necesidad.categoria_id,
       categoria_alimento.nombre AS categoria,
       necesidad.cantidad_requerida,
       necesidad.vigencia,
       necesidad.activa
     FROM necesidad
     JOIN receptor
       ON receptor.id = necesidad.receptor_id
     JOIN categoria_alimento
       ON categoria_alimento.id = necesidad.categoria_id
     WHERE receptor.usuario_id = $1
     ORDER BY necesidad.vigencia ASC, necesidad.id ASC`,
    [idUsuario],
  );

  return resultado.rows.map(formatearNecesidad);
}

export async function cancelarNecesidad(
  idUsuario: string,
  idNecesidad: string,
): Promise<NecesidadRespuesta> {
  const resultado = await grupoConexiones.query<{ id: string }>(
    `UPDATE necesidad
     SET activa = FALSE
     FROM receptor
     WHERE necesidad.id = $1
       AND necesidad.receptor_id = receptor.id
       AND receptor.usuario_id = $2
     RETURNING necesidad.id`,
    [idNecesidad, idUsuario],
  );

  const id = resultado.rows[0]?.id;

  if (!id) {
    throw new ErrorAplicacion(404, "No se encontró la necesidad.");
  }

  const necesidad = await consultarNecesidad(grupoConexiones, id);

  if (!necesidad) {
    throw new ErrorAplicacion(404, "No se encontró la necesidad.");
  }

  return necesidad;
}
