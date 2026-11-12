import jwt from "jsonwebtoken";
import { configuracion } from "../config/entorno.js";
import type { UsuarioAutenticado } from "./tipos.js";

export function crearTokenJWT(
  usuario: Pick<UsuarioAutenticado, "id" | "nombre" | "rol">,
): string {
  return jwt.sign(
    {
      nombre: usuario.nombre,
      rol: usuario.rol,
    },
    configuracion.secretoJWT,
    {
      subject: usuario.id,
      expiresIn: "7d",
    },
  );
}
