import type { RequestHandler } from "express";
import { obtenerReporte } from "../servicios/reportes.js";
import { responderExito } from "../utils/respuesta.js";
import { obtenerUsuarioAutenticado } from "../utils/usuarioSolicitud.js";

export const consultar: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const reporte = await obtenerReporte(usuario.id, usuario.rol);

  responderExito(respuesta, 200, reporte, "Reporte consultado correctamente.");
};
