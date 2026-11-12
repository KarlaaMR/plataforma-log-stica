import type { RequestHandler } from "express";
import {
  cancelarDonacion,
  confirmarEntrega,
  confirmarRecepcion,
  listarDonaciones,
  solicitarDonacion,
} from "../servicios/donaciones.js";
import type { DatosSolicitarDonacion } from "../servicios/esquemasLogistica.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { responderExito } from "../utils/respuesta.js";
import { obtenerUsuarioAutenticado } from "../utils/usuarioSolicitud.js";

export const solicitar: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const datos = respuesta.locals[
    "datosValidados"
  ] as DatosSolicitarDonacion;
  const donacion = await solicitarDonacion(usuario.id, datos.lote_id);

  responderExito(
    respuesta,
    201,
    donacion,
    "Donación solicitada correctamente.",
  );
};

export const confirmar: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const donacion = await confirmarEntrega(usuario.id, parametros.id);

  responderExito(
    respuesta,
    200,
    donacion,
    "Entrega confirmada correctamente.",
  );
};

export const recibir: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const donacion = await confirmarRecepcion(usuario.id, parametros.id);

  responderExito(
    respuesta,
    200,
    donacion,
    "Recepción confirmada correctamente.",
  );
};

export const cancelar: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);

  if (usuario.rol !== "donador" && usuario.rol !== "receptor") {
    throw new ErrorAplicacion(
      403,
      "Solo el donador o el receptor pueden cancelar.",
    );
  }

  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const donacion = await cancelarDonacion(
    usuario.id,
    usuario.rol,
    parametros.id,
  );

  responderExito(
    respuesta,
    200,
    donacion,
    "Donación cancelada correctamente.",
  );
};

export const listarPropias: RequestHandler = async (
  solicitud,
  respuesta,
) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const donaciones = await listarDonaciones(usuario.id, usuario.rol);

  responderExito(
    respuesta,
    200,
    donaciones,
    "Donaciones consultadas correctamente.",
  );
};
