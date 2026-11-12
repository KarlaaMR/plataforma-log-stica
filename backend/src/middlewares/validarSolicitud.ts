import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ErrorAplicacion } from "../utils/errores.js";

type FuenteSolicitud = "body" | "query";

export function validarSolicitud<T>(
  esquema: ZodType<T>,
  fuente: FuenteSolicitud = "body",
): RequestHandler {
  return (solicitud, respuesta, siguiente) => {
    const entrada = fuente === "body" ? solicitud.body : solicitud.query;
    const resultado = esquema.safeParse(entrada);

    if (!resultado.success) {
      const detalles = resultado.error.issues
        .map((problema) => {
          const campo = problema.path.length > 0
            ? `${problema.path.join(".")}: `
            : "";
          return `${campo}${problema.message}`;
        })
        .join("; ");

      siguiente(new ErrorAplicacion(400, `Solicitud no válida. ${detalles}`));
      return;
    }

    respuesta.locals["datosValidados"] = resultado.data;
    siguiente();
  };
}
