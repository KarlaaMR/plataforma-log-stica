import { Router } from "express";
import {
  categorias,
  productos,
} from "../controladores/catalogoControlador.js";
import { validarSolicitud } from "../middlewares/validarSolicitud.js";
import { esquemaBuscarProductos } from "../servicios/esquemas.js";

const rutasCatalogo = Router();

rutasCatalogo.get("/categorias", categorias);
rutasCatalogo.get(
  "/productos",
  validarSolicitud(esquemaBuscarProductos, "query"),
  productos,
);

export default rutasCatalogo;
