import type { ErrorRequestHandler } from "express";
import { ErrorAplicacion } from "../utils/errores.js";
import { registrarError } from "../utils/registrador.js";
import type { RespuestaAPI } from "../utils/respuesta.js";

interface ErrorPostgreSQL extends Error {
  code?: string;
}

export const manejarErrores: ErrorRequestHandler = (
  error: unknown,
  _solicitud,
  respuesta,
  _siguiente,
) => {
  let estadoHTTP = 500;
  let mensaje = "Ocurrió un error interno.";

  if (error instanceof ErrorAplicacion) {
    estadoHTTP = error.estadoHTTP;
    mensaje = error.message;
  } else if (error instanceof Error) {
    const errorBase = error as ErrorPostgreSQL;

    if (errorBase.code === "23505") {
      estadoHTTP = 409;
      mensaje = "Ya existe un registro con esos datos.";
    } else if (errorBase.code === "23503" || errorBase.code === "23514") {
      estadoHTTP = 400;
      mensaje = "Los datos no cumplen las reglas de la base de datos.";
    } else if (errorBase.code === "22P02") {
      estadoHTTP = 400;
      mensaje = "Uno de los datos tiene un formato no válido.";
    } else if (
      error.name === "SyntaxError" &&
      "status" in error &&
      error.status === 400
    ) {
      estadoHTTP = 400;
      mensaje = "El cuerpo de la solicitud no contiene JSON válido.";
    } else {
      registrarError("Error no controlado al procesar una solicitud.", error);
    }
  } else {
    registrarError("Error no controlado de tipo desconocido.");
  }

  const cuerpo: RespuestaAPI<null> = {
    ok: false,
    datos: null,
    mensaje,
  };

  respuesta.status(estadoHTTP).json(cuerpo);
};
