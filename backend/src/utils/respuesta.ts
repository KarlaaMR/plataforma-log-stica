import type { Response } from "express";

export interface RespuestaAPI<T> {
  ok: boolean;
  datos: T | null;
  mensaje: string;
}

export function responderExito<T>(
  respuesta: Response,
  estadoHTTP: number,
  datos: T,
  mensaje: string,
): void {
  const cuerpo: RespuestaAPI<T> = {
    ok: true,
    datos,
    mensaje,
  };

  respuesta.status(estadoHTTP).json(cuerpo);
}
