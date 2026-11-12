import type { RequestHandler } from "express";
import { ejecutarTareasDeVencimiento } from "../servicios/cron.js";
import { responderExito } from "../utils/respuesta.js";

export const ejecutarCron: RequestHandler = async (_solicitud, respuesta) => {
  const resultado = await ejecutarTareasDeVencimiento();

  responderExito(
    respuesta,
    200,
    resultado,
    "Tareas de vencimiento ejecutadas correctamente.",
  );
};
