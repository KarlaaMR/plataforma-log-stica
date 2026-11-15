import type { RequestHandler } from "express";
import {
  crearLote,
  listarLotesCercanos,
  listarLotesDonador,
  obtenerLoteCercano,
  obtenerLoteDonador,
  obtenerResumenDonador,
  obtenerResumenReceptor,
} from "../servicios/lotes.js";
import type {
  DatosCrearLote,
  DatosListarLotes,
  DatosRadioCercano,
} from "../servicios/esquemasLogistica.js";
import { responderExito } from "../utils/respuesta.js";
import { obtenerUsuarioAutenticado } from "../utils/usuarioSolicitud.js";

export const crear: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const datos = respuesta.locals["datosValidados"] as DatosCrearLote;
  const lote = await crearLote(usuario.id, datos);

  responderExito(respuesta, 201, lote, "Lote publicado correctamente.");
};

export const listarPropios: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const filtros = respuesta.locals["datosValidados"] as DatosListarLotes;
  const lotes = await listarLotesDonador(usuario.id, filtros);

  responderExito(respuesta, 200, lotes, "Lotes consultados correctamente.");
};

export const obtenerPropio: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const lote = await obtenerLoteDonador(usuario.id, parametros.id);

  responderExito(respuesta, 200, lote, "Lote consultado correctamente.");
};

export const cercanos: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const filtros = respuesta.locals["datosValidados"] as DatosRadioCercano;
  const lotes = await listarLotesCercanos(usuario.id, filtros);

  responderExito(
    respuesta,
    200,
    lotes,
    "Lotes cercanos consultados correctamente.",
  );
};

export const obtenerCercano: RequestHandler = async (solicitud, respuesta) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const parametros = respuesta.locals["datosValidados"] as { id: string };
  const lote = await obtenerLoteCercano(usuario.id, parametros.id);

  responderExito(
    respuesta,
    200,
    lote,
    "Detalle de la donación cercana consultado correctamente.",
  );
};

export const resumenDonador: RequestHandler = async (
  solicitud,
  respuesta,
) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const resumen = await obtenerResumenDonador(usuario.id);

  responderExito(
    respuesta,
    200,
    resumen,
    "Resumen del donador consultado correctamente.",
  );
};

export const resumenReceptor: RequestHandler = async (
  solicitud,
  respuesta,
) => {
  const usuario = obtenerUsuarioAutenticado(solicitud);
  const resumen = await obtenerResumenReceptor(usuario.id);

  responderExito(
    respuesta,
    200,
    resumen,
    "Resumen del receptor consultado correctamente.",
  );
};
