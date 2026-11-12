import type { RequestHandler } from "express";
import {
  iniciarSesion,
  registrarCuenta,
} from "../servicios/autenticacion.js";
import type {
  DatosInicioSesion,
  DatosRegistro,
} from "../servicios/esquemas.js";
import { responderExito } from "../utils/respuesta.js";

export const registrar: RequestHandler = async (_solicitud, respuesta) => {
  const datos = respuesta.locals["datosValidados"] as DatosRegistro;
  const sesion = await registrarCuenta(datos);

  responderExito(
    respuesta,
    201,
    sesion,
    "La cuenta se creó correctamente.",
  );
};

export const iniciar: RequestHandler = async (_solicitud, respuesta) => {
  const datos = respuesta.locals["datosValidados"] as DatosInicioSesion;
  const sesion = await iniciarSesion(datos);

  responderExito(
    respuesta,
    200,
    sesion,
    "La sesión se inició correctamente.",
  );
};
