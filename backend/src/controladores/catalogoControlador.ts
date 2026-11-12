import type { RequestHandler } from "express";
import {
  listarCategorias,
  listarProductos,
} from "../servicios/catalogo.js";
import type { DatosBusquedaProductos } from "../servicios/esquemas.js";
import { responderExito } from "../utils/respuesta.js";

export const categorias: RequestHandler = async (_solicitud, respuesta) => {
  const datos = await listarCategorias();
  responderExito(respuesta, 200, datos, "Categorías consultadas correctamente.");
};

export const productos: RequestHandler = async (_solicitud, respuesta) => {
  const filtros = respuesta.locals["datosValidados"] as DatosBusquedaProductos;
  const datos = await listarProductos(filtros);
  responderExito(respuesta, 200, datos, "Productos consultados correctamente.");
};
