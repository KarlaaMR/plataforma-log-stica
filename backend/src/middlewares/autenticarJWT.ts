import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { configuracion } from "../config/entorno.js";
import { ErrorAplicacion } from "../utils/errores.js";
import { esRolUsuario } from "../utils/tipos.js";

export const autenticarJWT: RequestHandler = (solicitud, _respuesta, siguiente) => {
  const cabecera = solicitud.header("authorization");
  const coincidencia = cabecera?.match(/^Bearer\s+(.+)$/i);

  if (!coincidencia) {
    siguiente(new ErrorAplicacion(401, "Se requiere un token de acceso."));
    return;
  }

  try {
    const contenido = jwt.verify(
      coincidencia[1],
      configuracion.secretoJWT,
    );

    if (typeof contenido !== "object" || !contenido.sub) {
      throw new ErrorAplicacion(401, "El token de acceso no es válido.");
    }

    const rol = contenido["rol"];
    const nombre = contenido["nombre"];

    if (!esRolUsuario(rol) || typeof nombre !== "string") {
      throw new ErrorAplicacion(401, "El token de acceso no es válido.");
    }

    solicitud.usuarioAutenticado = {
      id: contenido.sub,
      nombre,
      rol,
    };
    siguiente();
  } catch (error) {
    if (error instanceof ErrorAplicacion) {
      siguiente(error);
      return;
    }

    siguiente(new ErrorAplicacion(401, "El token de acceso expiró o no es válido."));
  }
};
