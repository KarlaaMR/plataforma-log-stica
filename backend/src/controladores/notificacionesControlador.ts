import type { RequestHandler } from "express";
import {
  contarNotificacionesNoLeidas,
  listarNotificaciones,
  marcarNotificacionLeida,
} from "../servicios/notificaciones.js";
import { responderExito } from "../utils/respuesta.js";
import { obtenerUsuarioAutenticado } from "../utils/usuarioSolicitud.js";

export const listar: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const notificaciones = await listarNotificaciones(usuario.id);

  responderExito(
    respuesta,
    200,
    notificaciones,
    "Notificaciones consultadas correctamente.",
  );
};

export const noLeidas: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const resultado = await contarNotificacionesNoLeidas(usuario.id);

  responderExito(
    respuesta,
    200,
    resultado,
    "Cantidad de notificaciones no leídas consultada correctamente.",
  );
};

export const marcarLeida: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const notificacion = await marcarNotificacionLeida(
    usuario.id,
    parametros.id,
  );

  responderExito(
    respuesta,
    200,
    notificacion,
    "Notificación marcada como leída.",
  );
};
