import type { RequestHandler } from "express";
import {
  cancelarNecesidad,
  crearNecesidad,
  listarNecesidades,
} from "../servicios/necesidades.js";
import type { DatosCrearNecesidad } from "../servicios/esquemasLogistica.js";
import { responderExito } from "../utils/respuesta.js";
import { obtenerUsuarioAutenticado } from "../utils/usuarioSolicitud.js";

export const crear: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const datos = respuesta.locals["datosValidados"] as DatosCrearNecesidad;
  const necesidad = await crearNecesidad(usuario.id, datos);

  responderExito(
    respuesta,
    201,
    necesidad,
    "Necesidad registrada correctamente.",
  );
};

export const listarPropias: RequestHandler = async (
  solicitud,
  respuesta,
) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const necesidades = await listarNecesidades(usuario.id);

  responderExito(
    respuesta,
    200,
    necesidades,
    "Necesidades consultadas correctamente.",
  );
};

export const cancelar: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const necesidad = await cancelarNecesidad(usuario.id, parametros.id);

  responderExito(
    respuesta,
    200,
    necesidad,
    "Necesidad cancelada correctamente.",
  );
};
