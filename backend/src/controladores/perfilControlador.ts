import type { RequestHandler } from "express";
import {
  guardarTokenNotificacion,
  obtenerPerfil,
} from "../servicios/perfil.js";
import type { DatosTokenNotificacion } from "../servicios/esquemas.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { responderExito } from "../utils/respuesta.js";

export const obtener: RequestHandler = async (solicitud, respuesta) => {
  const usuario = solicitud.usuarioAutenticado;

  if (!usuario) {
    throw new ErrorAplicacion(401, "Se requiere un token de acceso.");
  }

  const perfil = await obtenerPerfil(usuario.id);
  responderExito(respuesta, 200, perfil, "Perfil consultado correctamente.");
};

export const actualizarTokenNotificacion: RequestHandler = async (
  solicitud,
  respuesta,
) => {
  const usuario = solicitud.usuarioAutenticado;

  if (!usuario) {
    throw new ErrorAplicacion(401, "Se requiere un token de acceso.");
  }

  const datos = respuesta.locals["datosValidados"] as DatosTokenNotificacion;
  const resultado = await guardarTokenNotificacion(usuario.id, datos.token);

  responderExito(
    respuesta,
    200,
    resultado,
    "El token de notificaciones se guardó correctamente.",
  );
};
