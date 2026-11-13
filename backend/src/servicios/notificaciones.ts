import type { PoolClient } from "pg";
import { grupoConexiones } from "../config/baseDatos.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { registrarError } from "../utils/registrador.js";

export interface NotificacionUsuario {
  id: string;
  tipo: string;
  mensaje: string;
  referencia_id: string | null;
  fecha: Date;
  leida: boolean;
}

interface DatosExpo {
  referencia_id: string | null;
}

interface MensajeExpo {
  to: string;
  sound: "default";
  title: string;
  body: string;
  data: DatosExpo;
}

export async function guardarNotificacionesEnTransaccion(
  cliente: PoolClient,
  idsUsuarios: readonly string[],
  tipo: string,
  mensaje: string,
  referenciaId: string | null,
): Promise<void> {
  const idsUnicos = [...new Set(idsUsuarios)];

  if (idsUnicos.length === 0) {
    return;
  }

  await cliente.query(
    `INSERT INTO notificacion (usuario_id, tipo, mensaje, referencia_id)
     SELECT usuarios.id, $2, $3, $4
     FROM unnest($1::BIGINT[]) AS usuarios(id)`,
    [idsUnicos, tipo, mensaje, referenciaId],
  );
}

export async function enviarPushExpo(
  idsUsuarios: readonly string[],
  titulo: string,
  mensaje: string,
  referenciaId: string | null,
): Promise<void> {
  const idsUnicos = [...new Set(idsUsuarios)];

  if (idsUnicos.length === 0) {
    return;
  }

  const resultado = await grupoConexiones.query<{
    token_notificacion: string;
  }>(
    `SELECT token_notificacion
     FROM usuario
     WHERE id = ANY($1::BIGINT[])
       AND token_notificacion IS NOT NULL`,
    [idsUnicos],
  );

  const mensajes: MensajeExpo[] = resultado.rows.map((fila) => ({
    to: fila.token_notificacion,
    sound: "default",
    title: titulo,
    body: mensaje,
    data: { referencia_id: referenciaId },
  }));

  for (let indice = 0; indice < mensajes.length; indice += 100) {
    const grupo = mensajes.slice(indice, indice + 100);

    try {
      const respuesta = await fetch(
        "https://exp.host/--/api/v2/push/send",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Accept-Encoding": "gzip, deflate",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(grupo),
          signal: AbortSignal.timeout(10_000),
        },
      );

      if (!respuesta.ok) {
        registrarError(
          `Expo Push API respondió con estado HTTP ${respuesta.status}.`,
        );
        continue;
      }

      const cuerpo: unknown = await respuesta.json();
      if (
        typeof cuerpo === "object" &&
        cuerpo !== null &&
        "data" in cuerpo &&
        Array.isArray(cuerpo.data)
      ) {
        const rechazadas = cuerpo.data.filter(
          (ticket: unknown) =>
            typeof ticket === "object" &&
            ticket !== null &&
            "status" in ticket &&
            ticket.status === "error",
        ).length;

        if (rechazadas > 0) {
          registrarError(
            `Expo Push API rechazó ${rechazadas} notificaciones.`,
          );
        }
      }
    } catch (error) {
      registrarError("No se pudo enviar una notificación push de Expo.", error);
    }
  }
}

export async function listarNotificaciones(
  idUsuario: string,
): Promise<NotificacionUsuario[]> {
  const resultado = await grupoConexiones.query<NotificacionUsuario>(
    `SELECT id, tipo, mensaje, referencia_id, fecha, leida
     FROM notificacion
     WHERE usuario_id = $1
     ORDER BY fecha DESC, id DESC`,
    [idUsuario],
  );

  return resultado.rows;
}

export async function contarNotificacionesNoLeidas(
  idUsuario: string,
): Promise<{ cantidad: number }> {
  const resultado = await grupoConexiones.query<{ cantidad: string }>(
    `SELECT COUNT(*)::TEXT AS cantidad
     FROM notificacion
     WHERE usuario_id = $1
       AND leida = FALSE`,
    [idUsuario],
  );

  return { cantidad: Number(resultado.rows[0]?.cantidad ?? 0) };
}

export async function marcarNotificacionLeida(
  idUsuario: string,
  idNotificacion: string,
): Promise<NotificacionUsuario> {
  const resultado = await grupoConexiones.query<NotificacionUsuario>(
    `UPDATE notificacion
     SET leida = TRUE
     WHERE id = $1
       AND usuario_id = $2
     RETURNING id, tipo, mensaje, referencia_id, fecha, leida`,
    [idNotificacion, idUsuario],
  );

  const notificacion = resultado.rows[0];

  if (!notificacion) {
    throw new ErrorAplicacion(404, "No se encontró la notificación.");
  }

  return notificacion;
}
