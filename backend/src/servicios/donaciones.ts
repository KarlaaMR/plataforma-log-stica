import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { registrarError } from "../utils/registrador.js";
import type { RolUsuario } from "../utils/tipos.js";
import { ejecutarTransaccion } from "../utils/transaccion.js";
import {
  enviarPushExpo,
  guardarNotificacionesEnTransaccion,
} from "./notificaciones.js";

interface ResultadoSolicitud {
  id: string;
  lote_id: string;
  receptor_id: string;
  cantidad_asignada: string | number;
  estado: string;
  fecha_asignacion: Date;
  idUsuarioDonador: string;
}

export interface DonacionRespuesta {
  id: string;
  lote_id: string;
  receptor_id: string;
  cantidad_asignada: number;
  estado: string;
  fecha_asignacion: Date;
  fecha_recoleccion: Date | null;
  fecha_entrega: Date | null;
}

export interface DonacionConContraparte extends DonacionRespuesta {
  contraparte_nombre: string;
  contraparte_direccion: string;
  contraparte_telefono: string;
  producto: string;
  unidad_medida: string;
  fecha_caducidad: string;
}

interface DonacionBase extends Omit<DonacionRespuesta, "cantidad_asignada"> {
  cantidad_asignada: string | number;
}

function formatearDonacion(donacion: DonacionBase): DonacionRespuesta {
  return {
    ...donacion,
    cantidad_asignada: Number(donacion.cantidad_asignada),
  };
}

export async function solicitarDonacion(
  idUsuario: string,
  idLote: string,
): Promise<DonacionRespuesta> {
  const resultado = await ejecutarTransaccion(async (cliente) => {
    const loteResultado = await cliente.query<{
      id: string;
      donador_id: string;
      donador_usuario_id: string;
      cantidad: string | number;
      estatus: string;
    }>(
      `SELECT
         lote.id,
         lote.donador_id,
         donador.usuario_id AS donador_usuario_id,
         lote.cantidad,
         lote.estatus
       FROM lote
       JOIN donador
         ON donador.id = lote.donador_id
       WHERE lote.id = $1
       FOR UPDATE OF lote`,
      [idLote],
    );

    const lote = loteResultado.rows[0];

    if (!lote) {
      throw new ErrorAplicacion(404, "No se encontró el lote.");
    }

    if (lote.estatus !== "disponible") {
      throw new ErrorAplicacion(409, "ya no está disponible");
    }

    const receptor = await cliente.query<{ id: string }>(
      "SELECT id FROM receptor WHERE usuario_id = $1",
      [idUsuario],
    );

    if (!receptor.rows[0]) {
      throw new ErrorAplicacion(404, "No se encontró el perfil de receptor.");
    }

    const insertada = await cliente.query<ResultadoSolicitud>(
      `INSERT INTO donacion (lote_id, receptor_id, cantidad_asignada, estado)
       VALUES ($1, $2, $3, 'asignada')
       RETURNING
         id,
         lote_id,
         receptor_id,
         cantidad_asignada,
         estado,
         fecha_asignacion`,
      [lote.id, receptor.rows[0].id, lote.cantidad],
    );

    const donacion = insertada.rows[0];

    if (!donacion) {
      throw new ErrorAplicacion(500, "No se pudo registrar la donación.");
    }

    await cliente.query(
      "UPDATE lote SET estatus = 'asignado' WHERE id = $1",
      [lote.id],
    );

    await guardarNotificacionesEnTransaccion(
      cliente,
      [lote.donador_usuario_id],
      "donacion_asignada",
      "Tu donación fue asignada",
      donacion.id,
    );

    return {
      id: donacion.id,
      lote_id: donacion.lote_id,
      receptor_id: donacion.receptor_id,
      cantidad_asignada: Number(donacion.cantidad_asignada),
      estado: donacion.estado,
      fecha_asignacion: donacion.fecha_asignacion,
      fecha_recoleccion: null,
      fecha_entrega: null,
      idUsuarioDonador: lote.donador_usuario_id,
    };
  });

  try {
    await enviarPushExpo(
      [resultado.idUsuarioDonador],
      "Donación asignada",
      "Tu donación fue asignada",
      resultado.id,
    );
  } catch {
    registrarError(
      "No se pudo enviar la notificación push de la donación.",
    );
  }

  const { idUsuarioDonador: _idUsuarioDonador, ...donacion } = resultado;
  return donacion;
}

export async function confirmarEntrega(
  idUsuario: string,
  idDonacion: string,
): Promise<DonacionRespuesta> {
  return ejecutarTransaccion(async (cliente) => {
    const existente = await cliente.query<{
      id: string;
      estado: string;
    }>(
      `SELECT donacion.id, donacion.estado
       FROM donacion
       JOIN lote
         ON lote.id = donacion.lote_id
       JOIN donador
         ON donador.id = lote.donador_id
       WHERE donacion.id = $1
         AND donador.usuario_id = $2
       FOR UPDATE OF donacion, lote`,
      [idDonacion, idUsuario],
    );

    const donacion = existente.rows[0];

    if (!donacion) {
      throw new ErrorAplicacion(404, "No se encontró la donación.");
    }

    if (donacion.estado !== "asignada") {
      throw new ErrorAplicacion(
        409,
        "La donación debe estar asignada para confirmar la entrega.",
      );
    }

    const actualizada = await cliente.query<DonacionBase>(
      `UPDATE donacion
       SET estado = 'recolectada',
           fecha_recoleccion = now()
       WHERE id = $1
       RETURNING
         id,
         lote_id,
         receptor_id,
         cantidad_asignada,
         estado,
         fecha_asignacion,
         fecha_recoleccion,
         fecha_entrega`,
      [idDonacion],
    );

    const resultado = actualizada.rows[0];

    if (!resultado) {
      throw new ErrorAplicacion(500, "No se pudo confirmar la entrega.");
    }

    return formatearDonacion(resultado);
  });
}

export async function confirmarRecepcion(
  idUsuario: string,
  idDonacion: string,
): Promise<DonacionRespuesta> {
  return ejecutarTransaccion(async (cliente) => {
    const existente = await cliente.query<{
      id: string;
      lote_id: string;
      estado: string;
    }>(
      `SELECT donacion.id, donacion.lote_id, donacion.estado
       FROM donacion
       JOIN receptor
         ON receptor.id = donacion.receptor_id
       JOIN lote
         ON lote.id = donacion.lote_id
       WHERE donacion.id = $1
         AND receptor.usuario_id = $2
       FOR UPDATE OF donacion, lote`,
      [idDonacion, idUsuario],
    );

    const donacion = existente.rows[0];

    if (!donacion) {
      throw new ErrorAplicacion(404, "No se encontró la donación.");
    }

    if (donacion.estado !== "recolectada" && donacion.estado !== "asignada") {
      throw new ErrorAplicacion(
        409,
        "La donación ya no se puede confirmar como recibida.",
      );
    }

    const actualizada = await cliente.query<DonacionBase>(
      `UPDATE donacion
       SET estado = 'entregada',
           fecha_recoleccion = COALESCE(fecha_recoleccion, now()),
           fecha_entrega = now()
       WHERE id = $1
       RETURNING
         id,
         lote_id,
         receptor_id,
         cantidad_asignada,
         estado,
         fecha_asignacion,
         fecha_recoleccion,
         fecha_entrega`,
      [idDonacion],
    );

    const resultado = actualizada.rows[0];

    if (!resultado) {
      throw new ErrorAplicacion(500, "No se pudo confirmar la recepción.");
    }

    await cliente.query(
      "UPDATE lote SET estatus = 'entregado' WHERE id = $1",
      [donacion.lote_id],
    );

    return formatearDonacion(resultado);
  });
}

export async function cancelarDonacion(
  idUsuario: string,
  rol: RolUsuario,
  idDonacion: string,
): Promise<DonacionRespuesta> {
  return ejecutarTransaccion(async (cliente) => {
    const existente = await cliente.query<{
      id: string;
      lote_id: string;
      estado: string;
      donador_usuario_id: string;
      receptor_usuario_id: string;
    }>(
      `SELECT
         donacion.id,
         donacion.lote_id,
         donacion.estado,
         donador.usuario_id AS donador_usuario_id,
         receptor.usuario_id AS receptor_usuario_id
       FROM donacion
       JOIN lote
         ON lote.id = donacion.lote_id
       JOIN donador
         ON donador.id = lote.donador_id
       JOIN receptor
         ON receptor.id = donacion.receptor_id
       WHERE donacion.id = $1
       FOR UPDATE OF donacion, lote`,
      [idDonacion],
    );

    const donacion = existente.rows[0];

    if (!donacion) {
      throw new ErrorAplicacion(404, "No se encontró la donación.");
    }

    const esDonadorPropietario =
      rol === "donador" && donacion.donador_usuario_id === idUsuario;
    const esReceptorPropietario =
      rol === "receptor" && donacion.receptor_usuario_id === idUsuario;

    if (!esDonadorPropietario && !esReceptorPropietario) {
      throw new ErrorAplicacion(404, "No se encontró la donación.");
    }

    if (donacion.estado !== "asignada") {
      throw new ErrorAplicacion(
        409,
        "Solo se puede cancelar una donación asignada.",
      );
    }

    const actualizada = await cliente.query<DonacionBase>(
      `UPDATE donacion
       SET estado = 'cancelada'
       WHERE id = $1
       RETURNING
         id,
         lote_id,
         receptor_id,
         cantidad_asignada,
         estado,
         fecha_asignacion,
         fecha_recoleccion,
         fecha_entrega`,
      [idDonacion],
    );

    await cliente.query(
      "UPDATE lote SET estatus = 'disponible' WHERE id = $1",
      [donacion.lote_id],
    );

    const resultado = actualizada.rows[0];

    if (!resultado) {
      throw new ErrorAplicacion(500, "No se pudo cancelar la donación.");
    }

    return formatearDonacion(resultado);
  });
}

export async function listarDonaciones(
  idUsuario: string,
  rol: RolUsuario,
): Promise<DonacionConContraparte[]> {
  const porDonador = rol === "donador";
  const consulta = porDonador
    ? `SELECT
         donacion.id,
         donacion.lote_id,
         donacion.receptor_id,
         donacion.cantidad_asignada,
         donacion.estado,
         donacion.fecha_asignacion,
         donacion.fecha_recoleccion,
         donacion.fecha_entrega,
         receptor.nombre_organizacion AS contraparte_nombre,
         receptor.direccion AS contraparte_direccion,
         receptor.telefono AS contraparte_telefono,
         producto.nombre AS producto,
         producto.unidad_medida,
         lote.fecha_caducidad
       FROM donacion
       JOIN lote
         ON lote.id = donacion.lote_id
       JOIN donador
         ON donador.id = lote.donador_id
       JOIN receptor
         ON receptor.id = donacion.receptor_id
       JOIN producto
         ON producto.id = lote.producto_id
       WHERE donador.usuario_id = $1
       ORDER BY donacion.fecha_asignacion DESC, donacion.id DESC`
    : `SELECT
         donacion.id,
         donacion.lote_id,
         donacion.receptor_id,
         donacion.cantidad_asignada,
         donacion.estado,
         donacion.fecha_asignacion,
         donacion.fecha_recoleccion,
         donacion.fecha_entrega,
         donador.razon_social AS contraparte_nombre,
         donador.direccion AS contraparte_direccion,
         donador.telefono AS contraparte_telefono,
         producto.nombre AS producto,
         producto.unidad_medida,
         lote.fecha_caducidad
       FROM donacion
       JOIN lote
         ON lote.id = donacion.lote_id
       JOIN donador
         ON donador.id = lote.donador_id
       JOIN receptor
         ON receptor.id = donacion.receptor_id
       JOIN producto
         ON producto.id = lote.producto_id
       WHERE receptor.usuario_id = $1
       ORDER BY donacion.fecha_asignacion DESC, donacion.id DESC`;

  const resultado = await grupoConexiones.query<
    DonacionBase & Omit<DonacionConContraparte, keyof DonacionBase>
  >(consulta, [idUsuario]);

  return resultado.rows.map((donacion) => ({
    ...formatearDonacion(donacion),
    contraparte_nombre: donacion.contraparte_nombre,
    contraparte_direccion: donacion.contraparte_direccion,
    contraparte_telefono: donacion.contraparte_telefono,
    producto: donacion.producto,
    unidad_medida: donacion.unidad_medida,
    fecha_caducidad: donacion.fecha_caducidad,
  }));
}
