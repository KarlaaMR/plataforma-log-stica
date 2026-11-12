import type { Request } from "express";
import { ErrorAplicacion } from "./errores.js";
import type { UsuarioAutenticado } from "./tipos.js";

export function obtenerUsuarioAutenticado(
  solicitud: Request,
): UsuarioAutenticado {
  const usuario = solicitud.usuarioAutenticado;

  if (!usuario) {
    throw new ErrorAplicacion(401, "Se requiere una sesión activa.");
  }

  return usuario;
}
