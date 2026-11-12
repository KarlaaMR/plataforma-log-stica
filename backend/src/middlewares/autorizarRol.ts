import type { RequestHandler } from "express";
import { ErrorAplicacion } from "../utils/errores.js";
import type { RolUsuario } from "../utils/tipos.js";

export function autorizarRol(...rolesPermitidos: RolUsuario[]): RequestHandler {
  return (solicitud, _respuesta, siguiente) => {
    const rol = solicitud.usuarioAutenticado?.rol;

    if (!rol || !rolesPermitidos.includes(rol)) {
      siguiente(new ErrorAplicacion(403, "No tienes permiso para realizar esta acción."));
      return;
    }

    siguiente();
  };
}
